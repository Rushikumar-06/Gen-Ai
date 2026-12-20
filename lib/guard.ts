import "server-only";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { getAdmin } from "./admin";

export type Failure = { ok: false; error: string; fields?: Record<string, string> };
export type ActionResult = { ok: true } | Failure;
export type Admin = NonNullable<Awaited<ReturnType<typeof getAdmin>>>;

export const rowId = z.string().min(1).max(50);

export const fail = (error: string, fields?: Record<string, string>): Failure => ({ ok: false, error, fields });

export const SIGNED_OUT = fail("You’re signed out. Sign in again in another tab, then retry.");
export const GONE = fail("This no longer exists. Someone may have deleted it.");

export function invalid(error: z.ZodError): Failure {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) fields[issue.path.join(".")] ??= issue.message;
  return fail("Check the highlighted fields.", fields);
}

export const isCode = (error: unknown, code: string) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;

function explain(error: unknown): Failure {
  if (isCode(error, "P2025")) return GONE;
  if (error instanceof z.ZodError) return fail("That request wasn’t valid. Reload the page and try again.");
  console.error(error);
  return fail("The database didn’t respond. Your changes weren’t saved; try again.");
}

export async function guarded<T>(
  access: "owner" | "anyone",
  run: (admin: Admin) => Promise<T | Failure>,
): Promise<T | Failure> {
  try {
    const admin = await getAdmin();
    if (!admin) return SIGNED_OUT;
    if (access === "owner" && admin.role !== "OWNER") return fail("Only an owner can change this.");
    return await run(admin);
  } catch (error) {
    return explain(error);
  }
}
