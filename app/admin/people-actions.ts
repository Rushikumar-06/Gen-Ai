"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { canInvite, canManage, isStaff, isSuper, roleLabel, type Role } from "@/lib/access";
import { eraseAccount } from "@/lib/accounts";
import { audit } from "@/lib/admin";
import { CHECK } from "@/lib/form";
import { fail, GONE, guarded, invalid, NOT_YOURS, rowId, type ActionResult, type Failure } from "@/lib/guard";
import type { Person } from "@/lib/person";
import { prisma } from "@/lib/prisma";
import { absolute } from "@/lib/site";
import { inviteSchema, placementSchema } from "@/lib/validators";

export type LinkResult = { ok: true; url: string; email: string } | Failure;

const HOUR = 60 * 60 * 1000;
const NOT_YOU = fail("You can’t change your own role or remove yourself. Ask another Super Admin.");

async function makeLink(
  hours: number,
  data: { email: string; name: string; role: Role; branchId: string | null; personId?: string },
) {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  await prisma.$transaction([
    prisma.accessLink.deleteMany({ where: { email: data.email } }),
    prisma.accessLink.create({ data: { ...data, tokenHash, expiresAt: new Date(Date.now() + hours * HOUR) } }),
  ]);
  revalidatePath("/", "layout");
  return { ok: true as const, url: absolute(`/join/${token}`), email: data.email };
}

export async function invite(input: unknown): Promise<LinkResult> {
  return guarded("staff", async (admin) => {
    const parsed = inviteSchema.safeParse(input);
    if (!parsed.success) return invalid(parsed.error);
    const { email, role, branchId } = parsed.data;
    if (!canInvite(admin, role, branchId)) return NOT_YOURS;
    if (branchId && !(await prisma.branch.count({ where: { id: branchId } })))
      return fail(CHECK, { branchId: "That branch was removed. Choose another one." });

    const person = await prisma.person.findUnique({ where: { email } });
    if (person && isStaff(person)) return fail(CHECK, { email: "This person is already on the staff." });
    if (person && !canManage(admin, person))
      return fail(CHECK, { email: "This student is in another branch. Ask a Super Admin to invite them." });
    const link = await makeLink(72, { ...parsed.data, personId: person?.id });
    await audit(admin, `Invited as ${roleLabel(role)}:`, email);
    return link;
  });
}

export async function resetLink(idInput: string): Promise<LinkResult> {
  return guarded("staff", async (admin) => {
    const person = await prisma.person.findUnique({ where: { id: rowId.parse(idInput) } });
    if (!person || !canManage(admin, person)) return GONE;
    const { id: personId, email, name, role, branchId } = person;
    const link = await makeLink(24, { personId, email, name, role, branchId });
    await audit(admin, "Made a password link for", email);
    return link;
  });
}

export async function revokeLink(idInput: string): Promise<ActionResult> {
  return guarded("staff", async (admin) => {
    const link = await prisma.accessLink.findUnique({ where: { id: rowId.parse(idInput) } });
    if (!link || !canManage(admin, { ...link, id: link.personId ?? link.id })) return GONE;
    await prisma.accessLink.delete({ where: { id: link.id } });
    await audit(admin, "Cancelled the link for", link.email);
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

function changing<T>(
  admin: Person,
  idInput: string,
  run: (tx: Prisma.TransactionClient, person: { id: string; email: string; role: Role; branchId: string | null }) => Promise<T | Failure>,
): Promise<T | Failure> {
  const id = rowId.parse(idInput);
  if (id === admin.id) return Promise.resolve(NOT_YOU);
  return prisma.$transaction(async (tx) => {
    const supers = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "Person" WHERE "role" = 'SUPER_ADMIN' AND "suspendedAt" IS NULL FOR UPDATE`;
    if (isSuper(admin) && !supers.some((person) => person.id === admin.id)) return NOT_YOURS;
    const person = await tx.person.findUnique({ where: { id }, select: { id: true, email: true, role: true, branchId: true } });
    if (!person || !canManage(admin, person)) return GONE;
    await tx.accessLink.deleteMany({ where: { email: person.email } });
    return run(tx, person);
  });
}

export async function placePerson(id: string, input: unknown): Promise<ActionResult> {
  return guarded("staff", async (admin) => {
    const parsed = placementSchema.safeParse(input);
    if (!parsed.success) return invalid(parsed.error);
    const { role, branchId } = parsed.data;
    const result = await changing(admin, id, async (tx, person) => {
      if (!isStaff(person)) return fail("Students join the staff through an invite link.");
      if (!isSuper(admin) && (role !== "STUDENT" || branchId !== person.branchId)) return NOT_YOURS;
      if (branchId && !(await tx.branch.count({ where: { id: branchId } })))
        return fail(CHECK, { branchId: "That branch was removed. Choose another one." });
      await tx.person.update({ where: { id: person.id }, data: parsed.data });
      return { ok: true as const, email: person.email };
    });
    if (!result.ok) return result;
    await audit(admin, `Changed the role to ${roleLabel(role)}:`, result.email);
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

export async function suspend(id: string, on: boolean): Promise<ActionResult> {
  return guarded("staff", async (admin) => {
    const result = await changing(admin, id, async (tx, person) => {
      await tx.person.update({ where: { id: person.id }, data: { suspendedAt: on ? new Date() : null } });
      return { ok: true as const, email: person.email };
    });
    if (!result.ok) return result;
    await audit(admin, on ? "Suspended" : "Lifted the suspension of", result.email);
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

export async function deletePerson(id: string): Promise<ActionResult> {
  return guarded("super", async (admin) => {
    const result = await changing(admin, id, async (_, person) => ({ ok: true as const, email: person.email }));
    if (!result.ok) return result;
    await eraseAccount(id);
    await audit(admin, "Deleted the account of", result.email);
    revalidatePath("/", "layout");
    return { ok: true };
  });
}
