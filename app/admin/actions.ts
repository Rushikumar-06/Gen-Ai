"use server";

import { AuthError, CredentialsSignin } from "next-auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { audit, stores } from "@/lib/admin";
import { signIn, signOut } from "@/lib/auth";
import { CATEGORY_KIND_OF, CATEGORY_KINDS, KIND_LABELS, KINDS, type CategoryKind, type Kind } from "@/lib/content";
import { fail, GONE, guarded, invalid, isCode, rowId, type ActionResult, type Failure } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { fillSeats } from "@/lib/registration";
import { slugify } from "@/lib/rules";
import { categorySchema, schemas, settingsSchema } from "@/lib/validators";

export type SaveResult = { ok: true; id: string; slug?: string } | Failure;

const kindSchema = z.enum(KINDS);
const categoryKindSchema = z.enum(Object.keys(CATEGORY_KINDS) as [CategoryKind]);
const statusSchema = z.enum(["DRAFT", "PUBLISHED"]);

const problem = (name: string, message: string) => fail("Check the highlighted fields.", { [name]: message });

export async function saveContent(input: {
  kind: string;
  id: string | null;
  status: string;
  values: unknown;
}): Promise<SaveResult> {
  return guarded("anyone", async (admin) => {
    const kind = kindSchema.parse(input.kind);
    const id = rowId.nullable().parse(input.id);
    const status = statusSchema.parse(input.status);
    const parsed = schemas[kind].safeParse(input.values);
    if (!parsed.success) return invalid(parsed.error);

    const saved = await write(kind, id, status, parsed.data).catch((error) => {
      if (isCode(error, "P2002")) return problem("slug", "Another page already uses this address. Enter a different one.");
      throw error;
    });
    if ("error" in saved) return saved;
    if (kind === "events") await fillSeats(saved.id);
    const name = "name" in parsed.data ? parsed.data.name : parsed.data.title;
    await audit(admin, `${id ? "Saved" : "Created"} ${KIND_LABELS[kind].one}${status === "PUBLISHED" ? "" : " as a draft"}`, name);
    revalidatePath("/", "layout");
    return { ok: true, ...saved };
  });
}

async function write(
  kind: Kind,
  id: string | null,
  status: z.infer<typeof statusSchema>,
  values: Record<string, unknown>,
): Promise<{ id: string; slug?: string } | Failure> {
  const categoryKind = CATEGORY_KIND_OF[kind];
  if (categoryKind) {
    const found = await prisma.category.count({ where: { id: String(values.categoryId), kind: categoryKind } });
    if (!found) return problem("categoryId", "That option was removed. Choose another one.");
  }

  const data: Record<string, unknown> = { ...values, status };
  if ("slug" in values) {
    data.slug = values.slug || slugify(String(values.title));
    if (!data.slug) return problem("slug", "Enter a page address using English letters or numbers.");
  }

  const current = id
    ? await stores[kind].findUnique({ where: { id }, select: { publishedAt: true } })
    : { publishedAt: null };
  if (!current) return GONE;
  data.publishedAt = current.publishedAt ?? (status === "PUBLISHED" ? new Date() : null);

  const saved = id
    ? await stores[kind].update({ where: { id }, data })
    : await stores[kind].create({ data });
  return { id: saved.id, slug: saved.slug };
}

export async function deleteContent(kindInput: string, idInput: string): Promise<ActionResult> {
  return guarded("anyone", async (admin) => {
    const kind = kindSchema.parse(kindInput);
    const gone = await stores[kind].delete({ where: { id: rowId.parse(idInput) } });
    await audit(admin, `Deleted ${KIND_LABELS[kind].one}`, gone.title ?? gone.name ?? "");
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

export async function saveSettings(input: unknown): Promise<ActionResult> {
  return guarded("owner", async (admin) => {
    const parsed = settingsSchema.safeParse(input);
    if (!parsed.success) return invalid(parsed.error);
    await prisma.settings.upsert({
      where: { id: 1 },
      create: { id: 1, data: parsed.data },
      update: { data: parsed.data },
    });
    await audit(admin, "Changed", "site settings");
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

export async function saveCategory(input: {
  id: string | null;
  kind: string;
  values: unknown;
}): Promise<ActionResult> {
  return guarded("owner", async (admin) => {
    const kind = categoryKindSchema.parse(input.kind);
    const id = rowId.nullable().parse(input.id);
    const parsed = categorySchema.safeParse(input.values);
    if (!parsed.success) return invalid(parsed.error);
    try {
      if (id) await prisma.category.update({ where: { id, kind }, data: parsed.data });
      else {
        const slug = slugify(parsed.data.name);
        if (!slug) return fail("Use at least one English letter or number in the name.");
        const last = await prisma.category.aggregate({ where: { kind }, _max: { position: true } });
        await prisma.category.create({
          data: { ...parsed.data, kind, slug, position: (last._max.position ?? -1) + 1 },
        });
      }
    } catch (error) {
      if (isCode(error, "P2002")) return fail("There’s already one with this name.");
      throw error;
    }
    await audit(admin, id ? "Changed category" : "Added category", parsed.data.name);
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

export async function orderCategories(kindInput: string, idsInput: string[]): Promise<ActionResult> {
  return guarded("owner", async () => {
    const kind = categoryKindSchema.parse(kindInput);
    const ids = z.array(rowId).max(200).parse(idsInput);
    await prisma.$transaction(
      ids.map((id, position) => prisma.category.update({ where: { id, kind }, data: { position } })),
    );
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

export async function deleteCategory(idInput: string): Promise<ActionResult> {
  return guarded("owner", async (admin) => {
    try {
      const gone = await prisma.category.delete({ where: { id: rowId.parse(idInput) } });
      await audit(admin, "Deleted category", gone.name);
    } catch (error) {
      if (isCode(error, "P2003"))
        return fail("Something still uses this. Move that content to another option first.");
      throw error;
    }
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

export async function logIn(_: string | null, form: FormData) {
  try {
    await signIn("credentials", {
      email: form.get("email"),
      password: form.get("password"),
      redirectTo: "/admin",
    });
  } catch (error) {
    if (error instanceof CredentialsSignin)
      return error.code === "limit"
        ? "Too many attempts. Wait 15 minutes, then try again."
        : "That email and password don’t match an admin account.";
    if (error instanceof AuthError) return "Sign-in isn’t working right now. Try again in a minute.";
    throw error;
  }
  return null;
}

export async function logOut() {
  await signOut({ redirectTo: "/admin/login" });
}
