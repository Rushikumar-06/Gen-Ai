"use server";

import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { audit } from "@/lib/admin";
import { signIn } from "@/lib/auth";
import { fail, GONE, guarded, invalid, isCode, rowId, type ActionResult, type Failure } from "@/lib/guard";
import { visitor, withinLimit } from "@/lib/limit";
import { prisma } from "@/lib/prisma";
import { absolute } from "@/lib/site";
import { inviteSchema, nameSchema, passwordSchema } from "@/lib/validators";

export type LinkResult = { ok: true; url: string } | Failure;

const HOUR = 60 * 60 * 1000;
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

async function makeLink(
  hours: number,
  data: { email: string; name: string; role: "OWNER" | "EDITOR"; adminId?: string },
) {
  const token = randomBytes(32).toString("base64url");
  await prisma.$transaction([
    prisma.adminLink.deleteMany({ where: { email: data.email } }),
    prisma.adminLink.create({
      data: { ...data, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + hours * HOUR) },
    }),
  ]);
  return { ok: true as const, url: absolute(`/admin/join/${token}`) };
}

export async function invite(input: unknown): Promise<LinkResult> {
  return guarded("owner", async (admin) => {
    const parsed = inviteSchema.safeParse(input);
    if (!parsed.success) return invalid(parsed.error);
    if (await prisma.admin.count({ where: { email: parsed.data.email } }))
      return fail("Check the highlighted fields.", { email: "This person already has an account." });
    const link = await makeLink(72, parsed.data);
    await audit(admin, "Invited", parsed.data.email);
    return link;
  });
}

export async function resetLink(idInput: string): Promise<LinkResult> {
  return guarded("owner", async (admin) => {
    const person = await prisma.admin.findUnique({ where: { id: rowId.parse(idInput) } });
    if (!person) return GONE;
    const { id: adminId, email, name, role } = person;
    const link = await makeLink(24, { adminId, email, name, role });
    await audit(admin, "Made a password link for", email);
    return link;
  });
}

export async function revokeLink(idInput: string): Promise<ActionResult> {
  return guarded("owner", async (admin) => {
    const gone = await prisma.adminLink.delete({ where: { id: rowId.parse(idInput) } });
    await audit(admin, "Cancelled the link for", gone.email);
    return { ok: true };
  });
}

function asOwner<T>(adminId: string, run: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T | Failure> {
  return prisma.$transaction(async (tx) => {
    const owners = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "Admin" WHERE "role" = 'OWNER' FOR UPDATE`;
    return owners.some(({ id }) => id === adminId) ? run(tx) : fail("Only an owner can change this.");
  });
}

const NOT_YOU = fail("You can’t change your own role or remove yourself. Ask another owner.");

export async function setRole(idInput: string, roleInput: string): Promise<ActionResult> {
  return guarded("owner", async (admin) => {
    const id = rowId.parse(idInput);
    const role = z.enum(["OWNER", "EDITOR"]).parse(roleInput);
    if (id === admin.id) return NOT_YOU;
    return asOwner(admin.id, async (tx) => {
      const person = await tx.admin.update({ where: { id }, data: { role } });
      await audit(admin, role === "OWNER" ? "Made an owner:" : "Made an editor:", person.email);
      return { ok: true as const };
    });
  });
}

export async function removePerson(idInput: string): Promise<ActionResult> {
  return guarded("owner", async (admin) => {
    const id = rowId.parse(idInput);
    if (id === admin.id) return NOT_YOU;
    return asOwner(admin.id, async (tx) => {
      const person = await tx.admin.delete({ where: { id } });
      await tx.adminLink.deleteMany({ where: { email: person.email } });
      await audit(admin, "Removed", person.email);
      return { ok: true as const };
    });
  });
}

export async function saveName(input: unknown): Promise<ActionResult> {
  return guarded("anyone", async (admin) => {
    const parsed = nameSchema.safeParse(input);
    if (!parsed.success) return invalid(parsed.error);
    await prisma.admin.update({ where: { id: admin.id }, data: parsed.data });
    return { ok: true };
  });
}

export async function changePassword(input: { current: string; password: string }): Promise<ActionResult> {
  return guarded("anyone", async (admin) => {
    const current = z.string().max(200).parse(input.current);
    const parsed = z.object({ password: passwordSchema }).safeParse(input);
    if (!parsed.success) return invalid(parsed.error);
    if (!(await withinLimit("password", admin.id, 10, 15)))
      return fail("Too many attempts. Wait 15 minutes, then try again.");
    const { passwordHash } = await prisma.admin.findUniqueOrThrow({ where: { id: admin.id } });
    if (!(await bcrypt.compare(current, passwordHash)))
      return fail("Check the highlighted fields.", { current: "This isn’t your current password." });
    await setPassword(admin.id, parsed.data.password);
    await audit(admin, "Changed password for", admin.email);
    try {
      await signIn("credentials", { email: admin.email, password: parsed.data.password, redirect: false });
    } catch (error) {
      if (error instanceof AuthError) return fail("Your password is changed. Sign in again to continue.");
      throw error;
    }
    return { ok: true };
  });
}

const setPassword = async (id: string, password: string) =>
  prisma.admin.update({
    where: { id },
    data: { passwordHash: await bcrypt.hash(password, 12), sessionVersion: { increment: 1 } },
  });

export async function join(token: string, _: string | null, form: FormData): Promise<string | null> {
  const password = passwordSchema.safeParse(form.get("password"));
  if (!password.success) return password.error.issues[0].message;
  if (password.data !== form.get("again")) return "The two passwords don’t match.";
  const expired = "This link has expired or was already used. Ask an owner for a new one.";
  let email: string;
  try {
    if (!(await withinLimit("join", await visitor(), 20, 15))) return "Too many attempts. Wait 15 minutes, then try again.";
    const tokenHash = hashToken(token);
    const passwordHash = await bcrypt.hash(password.data, 12);
    const used = await prisma.$transaction(async (tx) => {
      const { count } = await tx.adminLink.updateMany({
        where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
        data: { usedAt: new Date() },
      });
      if (!count) return null;
      const link = await tx.adminLink.findUniqueOrThrow({ where: { tokenHash } });
      const person = link.adminId
        ? await tx.admin.update({
            where: { id: link.adminId },
            data: { passwordHash, sessionVersion: { increment: 1 } },
          })
        : await tx.admin.create({
            data: { email: link.email, name: link.name, role: link.role, passwordHash },
          });
      return { person, isNew: !link.adminId };
    });
    if (!used) return expired;
    email = used.person.email;
    await audit(used.person, used.isNew ? "Joined as" : "Set a new password for", email);
  } catch (error) {
    if (isCode(error, "P2002")) return "There’s already an account with this email. Sign in instead.";
    console.error(error);
    return "Something went wrong on our side. The link still works; try again.";
  }
  try {
    await signIn("credentials", { email, password: password.data, redirectTo: "/admin" });
  } catch (error) {
    if (error instanceof AuthError) return "Your password is set. Go to the sign-in page to continue.";
    throw error;
  }
  return null;
}
