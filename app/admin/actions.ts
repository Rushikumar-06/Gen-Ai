"use server";

import { AuthError } from "next-auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { getAdmin } from "@/lib/admin";
import { signIn, signOut } from "@/lib/auth";
import { KINDS } from "@/lib/content";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/rules";
import { schemas } from "@/lib/validators";

type Failure = { ok: false; error: string; fields?: Record<string, string> };
export type SaveResult = { ok: true; id: string; slug?: string } | Failure;
export type ActionResult = { ok: true } | Failure;

const target = z.object({ kind: z.enum(KINDS), id: z.string().min(1).max(50) });
const statusSchema = z.enum(["DRAFT", "PUBLISHED"]);

const SIGNED_OUT: Failure = {
  ok: false,
  error: "You're signed out. Sign in again in another tab, then retry.",
};
const GONE: Failure = {
  ok: false,
  error: "This item no longer exists. Someone may have deleted it.",
};

const slugError = (message: string): Failure => ({
  ok: false,
  error: "Check the highlighted fields.",
  fields: { slug: message },
});

function explain(error: unknown): Failure {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002")
      return slugError("Another page already uses this address. Enter a different one.");
    if (error.code === "P2025") return GONE;
  }
  console.error(error);
  return { ok: false, error: "The database didn't respond. Your changes weren't saved; try again." };
}

export async function saveContent(input: {
  kind: string;
  id: string | null;
  status: string;
  values: unknown;
}): Promise<SaveResult> {
  if (!(await getAdmin())) return SIGNED_OUT;

  const kind = z.enum(KINDS).parse(input.kind);
  const id = z.string().min(1).max(50).nullable().parse(input.id);
  const status = statusSchema.parse(input.status);

  const parsed = schemas[kind].safeParse(input.values);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues)
      fields[String(issue.path[0])] ??= issue.message;
    return { ok: false, error: "Check the highlighted fields.", fields };
  }

  try {
    const saved = await write(kind, id, status, parsed.data);
    if (!saved) return GONE;
    if ("ok" in saved) return saved;
    revalidatePath("/", "layout");
    return { ok: true, ...saved };
  } catch (error) {
    return explain(error);
  }
}

async function write(
  kind: (typeof KINDS)[number],
  id: string | null,
  status: z.infer<typeof statusSchema>,
  values: unknown,
): Promise<{ id: string; slug?: string } | Failure | null> {
  const publishing = async (
    find: (id: string) => Promise<{ publishedAt: Date | null } | null>,
  ) => {
    const current = id ? await find(id) : { publishedAt: null };
    if (!current) return null;
    return {
      status,
      publishedAt: current.publishedAt ?? (status === "PUBLISHED" ? new Date() : null),
    };
  };
  const select = { publishedAt: true } as const;

  if (kind === "updates") {
    const state = await publishing((id) => prisma.update.findUnique({ where: { id }, select }));
    if (!state) return null;
    const data = { ...(values as z.output<typeof schemas.updates>), ...state };
    const saved = id
      ? await prisma.update.update({ where: { id }, data })
      : await prisma.update.create({ data });
    return { id: saved.id };
  }

  const entry = values as z.output<typeof schemas.articles | typeof schemas.events>;
  const slug = entry.slug || slugify(entry.title);
  if (!slug) return slugError("Enter a page address using English letters or numbers.");

  if (kind === "articles") {
    const state = await publishing((id) => prisma.article.findUnique({ where: { id }, select }));
    if (!state) return null;
    const data = { ...(values as z.output<typeof schemas.articles>), ...state, slug };
    const saved = id
      ? await prisma.article.update({ where: { id }, data })
      : await prisma.article.create({ data });
    return { id: saved.id, slug };
  }

  const state = await publishing((id) => prisma.event.findUnique({ where: { id }, select }));
  if (!state) return null;
  const data = { ...(values as z.output<typeof schemas.events>), ...state, slug };
  const saved = id
    ? await prisma.event.update({ where: { id }, data })
    : await prisma.event.create({ data });
  return { id: saved.id, slug };
}

export async function deleteContent(kindInput: string, idInput: string): Promise<ActionResult> {
  if (!(await getAdmin())) return SIGNED_OUT;
  const { kind, id } = target.parse({ kind: kindInput, id: idInput });
  try {
    if (kind === "articles") await prisma.article.delete({ where: { id } });
    if (kind === "updates") await prisma.update.delete({ where: { id } });
    if (kind === "events") await prisma.event.delete({ where: { id } });
  } catch (error) {
    return explain(error);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function logIn(_: string | null, form: FormData) {
  try {
    await signIn("credentials", {
      email: form.get("email"),
      password: form.get("password"),
      redirectTo: "/admin",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return error.type === "CredentialsSignin"
        ? "That email and password don't match an admin account."
        : "Sign-in isn't working right now. Try again in a minute.";
    }
    throw error;
  }
  return null;
}

export async function logOut() {
  await signOut({ redirectTo: "/admin/login" });
}
