"use server";

import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { AuthError, CredentialsSignin } from "next-auth";
import { redirect } from "next/navigation";
import { isStaff, roleLabel, type Role } from "@/lib/access";
import { audit } from "@/lib/admin";
import { signIn, signOut } from "@/lib/auth";
import { CHECK, localPath, problems, read, TRAP, TRAPPED, type FormState } from "@/lib/form";
import { isCode } from "@/lib/guard";
import { visitor, withinLimit } from "@/lib/limit";
import { prisma } from "@/lib/prisma";
import { passwordSchema, signUpSchema } from "@/lib/validators";

const WAIT = "Too many attempts. Wait 15 minutes, then try again.";
const REFUSED: Record<string, string> = {
  limit: WAIT,
  suspended: "This account is suspended. Contact the club if you think that’s a mistake.",
};

function landing(role: Role, next: string | null) {
  const path = localPath(next);
  if (isStaff({ role })) return path ?? "/admin";
  return path && !/^\/admin(\/|$)/.test(path) ? path : "/account";
}

export async function logIn(next: string | null, _: FormState, form: FormData): Promise<FormState> {
  const { email = "", password = "" } = read(form);
  let role: Role;
  try {
    await signIn("credentials", { email, password, redirect: false });
    const person = await prisma.person.findUniqueOrThrow({
      where: { email: email.trim().toLowerCase() },
      select: { role: true },
    });
    role = person.role;
  } catch (error) {
    if (error instanceof CredentialsSignin)
      return { error: REFUSED[error.code] ?? "That email and password don’t match an account.", values: { email } };
    console.error(error);
    return { error: "Sign-in isn’t working right now. Try again in a minute.", values: { email } };
  }
  redirect(landing(role, next));
}

export async function signUp(next: string | null, _: FormState, form: FormData): Promise<FormState> {
  const input = read(form);
  const values = { name: input.name ?? "", email: input.email ?? "", branchId: input.branchId ?? "" };
  if (input[TRAP]) return { error: TRAPPED, values };
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return { error: CHECK, fields: problems(parsed.error), values };
  const { name, email, password, branchId } = parsed.data;
  try {
    if (!(await withinLimit("sign-up", await visitor(), 300, 60)))
      return { error: "Too many sign-ups from this network. Try again in an hour.", values };
    if (!(await prisma.branch.count({ where: { id: branchId } })))
      return { error: CHECK, fields: { branchId: "That branch was removed. Choose another one." }, values };
    await prisma.person.create({
      data: { name, email, branchId, role: "STUDENT", passwordHash: await bcrypt.hash(password, 12) },
    });
  } catch (error) {
    if (isCode(error, "P2002"))
      return { error: CHECK, fields: { email: "There’s already an account with this email. Sign in instead." }, values };
    console.error(error);
    return { error: "Something went wrong on our side. Your account wasn’t made; try again.", values };
  }
  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch (error) {
    if (error instanceof AuthError) redirect("/sign-in");
    throw error;
  }
  redirect(landing("STUDENT", next));
}

export async function join(token: string, _: FormState, form: FormData): Promise<FormState> {
  const password = passwordSchema.safeParse(form.get("password"));
  if (!password.success) return { error: CHECK, fields: { password: password.error.issues[0].message } };
  if (password.data !== form.get("again"))
    return { error: CHECK, fields: { again: "The two passwords don’t match." } };
  let person: { id: string; name: string; email: string; role: Role };
  try {
    if (!(await withinLimit("join", await visitor(), 40, 15))) return { error: WAIT };
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const passwordHash = await bcrypt.hash(password.data, 12);
    const used = await prisma.$transaction(async (tx) => {
      const { count } = await tx.accessLink.updateMany({
        where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
        data: { usedAt: new Date() },
      });
      if (!count) return null;
      const { email, name, role, branchId } = await tx.accessLink.findUniqueOrThrow({ where: { tokenHash } });
      return tx.person.upsert({
        where: { email },
        update: { passwordHash, role, branchId, sessionVersion: { increment: 1 } },
        create: { email, name, passwordHash, role, branchId },
      });
    });
    if (!used) return { error: "This link has expired or was already used. Ask for a new one." };
    person = used;
    await audit(person, `Set a password as ${roleLabel(person.role)}:`, person.email);
  } catch (error) {
    console.error(error);
    return { error: "Something went wrong on our side. The link still works; try again." };
  }
  try {
    await signIn("credentials", { email: person.email, password: password.data, redirect: false });
  } catch (error) {
    if (error instanceof AuthError) redirect("/sign-in");
    throw error;
  }
  redirect(landing(person.role, null));
}

export async function logOut() {
  await signOut({ redirectTo: "/" });
}
