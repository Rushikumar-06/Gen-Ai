"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isStaff } from "@/lib/access";
import { eraseAccount } from "@/lib/accounts";
import { audit } from "@/lib/admin";
import { signIn, signOut } from "@/lib/auth";
import { CHECK } from "@/lib/form";
import { fail, guarded, invalid, type ActionResult, type Failure } from "@/lib/guard";
import { withinLimit } from "@/lib/limit";
import { prisma } from "@/lib/prisma";
import { detailsSchema, nameSchema, passwordSchema } from "@/lib/validators";

export async function saveDetails(input: unknown): Promise<ActionResult> {
  return guarded("person", async (person) => {
    const parsed = (isStaff(person) ? nameSchema : detailsSchema).safeParse(input);
    if (!parsed.success) return invalid(parsed.error);
    if ("branchId" in parsed.data && !(await prisma.branch.count({ where: { id: String(parsed.data.branchId) } })))
      return fail(CHECK, { branchId: "That branch was removed. Choose another one." });
    await prisma.person.update({ where: { id: person.id }, data: parsed.data });
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

async function wrongPassword(id: string, input: unknown): Promise<Failure | null> {
  const password = z.string().max(200).parse(input);
  if (!(await withinLimit("password", id, 10, 15))) return fail("Too many attempts. Wait 15 minutes, then try again.");
  const { passwordHash } = await prisma.person.findUniqueOrThrow({ where: { id } });
  return (await bcrypt.compare(password, passwordHash))
    ? null
    : fail(CHECK, { current: "This isn’t your current password." });
}

export async function changePassword(input: { current: string; password: string }): Promise<ActionResult> {
  return guarded("person", async ({ id, name, email, role }) => {
    const parsed = z.object({ password: passwordSchema }).safeParse(input);
    if (!parsed.success) return invalid(parsed.error);
    const wrong = await wrongPassword(id, input.current);
    if (wrong) return wrong;
    const { password } = parsed.data;
    await prisma.person.update({
      where: { id },
      data: { passwordHash: await bcrypt.hash(password, 12), sessionVersion: { increment: 1 } },
    });
    if (isStaff({ role })) await audit({ id, name }, "Changed password for", email);
    try {
      await signIn("credentials", { email, password, redirect: false });
    } catch (error) {
      if (error instanceof AuthError) return fail("Your password is changed. Sign in again to continue.");
      throw error;
    }
    return { ok: true };
  });
}

export async function deleteMyAccount(input: { current: string }): Promise<ActionResult> {
  return guarded("person", async (person) => {
    if (isStaff(person)) return fail("Staff accounts are removed by a Super Admin.");
    const wrong = await wrongPassword(person.id, input.current);
    if (wrong) return wrong;
    await eraseAccount(person.id);
    revalidatePath("/", "layout");
    await signOut({ redirect: false });
    return { ok: true };
  });
}
