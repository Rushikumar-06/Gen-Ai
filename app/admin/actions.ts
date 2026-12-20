"use server";

import { AuthError } from "next-auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { audit, getAdmin, stores } from "@/lib/admin";
import { signIn, signOut } from "@/lib/auth";
import { CATEGORY_KIND_OF, CATEGORY_KINDS, KIND_LABELS, KINDS, type CategoryKind, type Kind } from "@/lib/content";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/rules";
import { categorySchema, schemas, settingsSchema } from "@/lib/validators";

type Failure = { ok: false; error: string; fields?: Record<string, string> };
export type SaveResult = { ok: true; id: string; slug?: string } | Failure;
export type ActionResult = { ok: true } | Failure;

const target = z.object({ kind: z.enum(KINDS), id: z.string().min(1).max(50) });
const categoryKindSchema = z.enum(Object.keys(CATEGORY_KINDS) as [CategoryKind]);
const statusSchema = z.enum(["DRAFT", "PUBLISHED"]);

const SIGNED_OUT: Failure = {
  ok: false,
  error: "You're signed out. Sign in again in another tab, then retry.",
};
const GONE: Failure = {
  ok: false,
  error: "This item no longer exists. Someone may have deleted it.",
};

const OWNER_ONLY: Failure = { ok: false, error: "Only an owner can change this." };

function invalid(error: z.ZodError): Failure {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) fields[issue.path.join(".")] ??= issue.message;
  return { ok: false, error: "Check the highlighted fields.", fields };
}

const nameError = (message: string): Failure => ({ ok: false, error: message, fields: { name: message } });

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
  const admin = await getAdmin();
  if (!admin) return SIGNED_OUT;

  const kind = z.enum(KINDS).parse(input.kind);
  const id = z.string().min(1).max(50).nullable().parse(input.id);
  const status = statusSchema.parse(input.status);

  const parsed = schemas[kind].safeParse(input.values);
  if (!parsed.success) return invalid(parsed.error);

  try {
    const saved = await write(kind, id, status, parsed.data);
    if (!saved) return GONE;
    if ("ok" in saved) return saved;
    const name = "name" in parsed.data ? parsed.data.name : parsed.data.title;
    await audit(admin, `${id ? "Saved" : "Created"} ${KIND_LABELS[kind].one}${status === "PUBLISHED" ? "" : " as a draft"}`, name);
    revalidatePath("/", "layout");
    return { ok: true, ...saved };
  } catch (error) {
    return explain(error);
  }
}

async function write(
  kind: Kind,
  id: string | null,
  status: z.infer<typeof statusSchema>,
  values: Record<string, unknown>,
): Promise<{ id: string; slug?: string } | Failure | null> {
  const categoryKind = CATEGORY_KIND_OF[kind];
  if (categoryKind) {
    const found = await prisma.category.count({
      where: { id: String(values.categoryId), kind: categoryKind },
    });
    if (!found)
      return {
        ok: false,
        error: "Check the highlighted fields.",
        fields: { categoryId: "That option was removed. Choose another one." },
      };
  }

  const data: Record<string, unknown> = { ...values, status };
  if ("slug" in values) {
    data.slug = values.slug || slugify(String(values.title));
    if (!data.slug) return slugError("Enter a page address using English letters or numbers.");
  }

  const current = id
    ? await stores[kind].findUnique({ where: { id }, select: { publishedAt: true } })
    : { publishedAt: null };
  if (!current) return null;
  data.publishedAt = current.publishedAt ?? (status === "PUBLISHED" ? new Date() : null);

  const saved = id
    ? await stores[kind].update({ where: { id }, data })
    : await stores[kind].create({ data });
  return { id: saved.id, slug: saved.slug };
}

export async function deleteContent(kindInput: string, idInput: string): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return SIGNED_OUT;
  const { kind, id } = target.parse({ kind: kindInput, id: idInput });
  try {
    const gone = await stores[kind].delete({ where: { id } });
    await audit(admin, `Deleted ${KIND_LABELS[kind].one}`, gone.title ?? gone.name ?? id);
  } catch (error) {
    return explain(error);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveSettings(input: unknown): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return SIGNED_OUT;
  if (admin.role !== "OWNER") return OWNER_ONLY;
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  try {
    await prisma.settings.upsert({
      where: { id: 1 },
      create: { id: 1, data: parsed.data },
      update: { data: parsed.data },
    });
  } catch (error) {
    return explain(error);
  }
  await audit(admin, "Changed", "site settings");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveCategory(input: {
  id: string | null;
  kind: string;
  values: unknown;
}): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return SIGNED_OUT;
  if (admin.role !== "OWNER") return OWNER_ONLY;
  const kind = categoryKindSchema.parse(input.kind);
  const id = z.string().min(1).max(50).nullable().parse(input.id);
  const parsed = categorySchema.safeParse(input.values);
  if (!parsed.success) return invalid(parsed.error);
  try {
    if (id) await prisma.category.update({ where: { id, kind }, data: parsed.data });
    else {
      const slug = slugify(parsed.data.name);
      if (!slug) return nameError("Use at least one English letter or number in the name.");
      const last = await prisma.category.aggregate({ where: { kind }, _max: { position: true } });
      await prisma.category.create({
        data: { ...parsed.data, kind, slug, position: (last._max.position ?? -1) + 1 },
      });
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
      return nameError("There's already one with this name.");
    return explain(error);
  }
  await audit(admin, id ? "Changed category" : "Added category", parsed.data.name);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function orderCategories(kindInput: string, idsInput: string[]): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return SIGNED_OUT;
  if (admin.role !== "OWNER") return OWNER_ONLY;
  const kind = categoryKindSchema.parse(kindInput);
  const ids = z.array(z.string().min(1).max(50)).max(200).parse(idsInput);
  try {
    await prisma.$transaction(
      ids.map((id, position) => prisma.category.update({ where: { id, kind }, data: { position } })),
    );
  } catch (error) {
    return explain(error);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteCategory(idInput: string): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return SIGNED_OUT;
  if (admin.role !== "OWNER") return OWNER_ONLY;
  const id = z.string().min(1).max(50).parse(idInput);
  try {
    const gone = await prisma.category.delete({ where: { id } });
    await audit(admin, "Deleted category", gone.name);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003")
      return { ok: false, error: "Something still uses this. Move that content to another option first." };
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
