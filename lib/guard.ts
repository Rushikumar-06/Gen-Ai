import "server-only";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { isStaff, isSuper } from "./access";
import { CHECK, problems } from "./form";
import { getPerson, type Person } from "./person";

export type Failure = { ok: false; error: string; fields?: Record<string, string> };
export type ActionResult = { ok: true } | Failure;
export const rowId = z.string().min(1).max(50);

export const fail = (error: string, fields?: Record<string, string>): Failure => ({ ok: false, error, fields });

export const SIGNED_OUT = fail("You’re signed out. Sign in again in another tab, then retry.");
export const GONE = fail("This no longer exists. Someone may have deleted it.");

export const NOT_YOURS = fail("Your role doesn’t cover this. Ask a Super Admin.");
export const invalid = (error: z.ZodError) => fail(CHECK, problems(error));

export const isCode = (error: unknown, code: string) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;

function explain(error: unknown): Failure {
  if (isCode(error, "P2025")) return GONE;
  if (error instanceof z.ZodError) return fail("That request wasn’t valid. Reload the page and try again.");
  console.error(error);
  return fail("The database didn’t respond. Your changes weren’t saved; try again.");
}

const ALLOWED = { super: isSuper, staff: isStaff, person: () => true };

export async function guarded<T>(
  access: keyof typeof ALLOWED,
  run: (person: Person) => Promise<T | Failure>,
): Promise<T | Failure> {
  try {
    const person = await getPerson();
    if (!person) return SIGNED_OUT;
    if (!ALLOWED[access](person)) return NOT_YOURS;
    return await run(person);
  } catch (error) {
    return explain(error);
  }
}
