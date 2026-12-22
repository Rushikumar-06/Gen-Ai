"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { canReach, homeBranch, isSuper, kindsOf } from "@/lib/access";
import { audit, EDITABLE, stores, withinReach } from "@/lib/admin";
import { CATEGORY_KIND_OF, CATEGORY_KINDS, isFixed, KIND_LABELS, KINDS, type CategoryKind, type Kind } from "@/lib/content";
import { CHECK } from "@/lib/form";
import { fail, GONE, guarded, invalid, isCode, NOT_YOURS, rowId, type ActionResult, type Failure } from "@/lib/guard";
import type { Person } from "@/lib/person";
import { prisma } from "@/lib/prisma";
import { fillSeats } from "@/lib/registration";
import { slugify } from "@/lib/rules";
import { branchSchema, categorySchema, schemas, settingsSchema } from "@/lib/validators";

export type SaveResult = { ok: true; id: string; slug?: string } | Failure;

const kindSchema = z.enum(KINDS);
const categoryKindSchema = z.enum(Object.keys(CATEGORY_KINDS) as [CategoryKind]);
const statusSchema = z.enum(["DRAFT", "PUBLISHED"]);

const problem = (name: string, message: string) => fail(CHECK, { [name]: message });

export async function saveContent(input: {
  kind: string;
  id: string | null;
  status: string;
  values: unknown;
}): Promise<SaveResult> {
  return guarded("staff", async (admin) => {
    const kind = kindSchema.parse(input.kind);
    if (!kindsOf(admin).includes(kind)) return NOT_YOURS;
    const id = rowId.nullable().parse(input.id);
    const status = statusSchema.parse(input.status);
    const parsed = schemas[kind].safeParse(input.values);
    if (!parsed.success) return invalid(parsed.error);

    const saved = await write(admin, kind, id, status, parsed.data).catch((error) => {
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
  admin: Person,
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
  if (!isSuper(admin)) data.branchId = homeBranch(admin);
  else if (values.branchId && !(await prisma.branch.count({ where: { id: String(values.branchId) } })))
    return problem("branchId", "That branch was removed. Choose another one.");
  if ("slug" in values) {
    data.slug = values.slug || slugify(String(values.title));
    if (!data.slug) return problem("slug", "Enter a page address using English letters or numbers.");
  }

  const current = id
    ? await stores[kind].findUnique({ where: { id, ...EDITABLE }, select: { publishedAt: true, branchId: true } })
    : { publishedAt: null, branchId: null };
  if (!current || (id && !canReach(admin, current.branchId))) return GONE;
  data.publishedAt = current.publishedAt ?? (status === "PUBLISHED" ? new Date() : null);

  const saved = id
    ? await stores[kind].update({ where: { id }, data })
    : await stores[kind].create({ data });
  return { id: saved.id, slug: saved.slug };
}

export async function deleteContent(kindInput: string, idInput: string): Promise<ActionResult> {
  return guarded("staff", async (admin) => {
    const kind = kindSchema.parse(kindInput);
    if (!kindsOf(admin).includes(kind)) return NOT_YOURS;
    const gone = await stores[kind].delete({ where: { id: rowId.parse(idInput), ...EDITABLE, ...withinReach(admin) } });
    await audit(admin, `Deleted ${KIND_LABELS[kind].one}`, gone.title ?? gone.name ?? "");
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

export async function saveSettings(input: unknown): Promise<ActionResult> {
  return guarded("super", async (admin) => {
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
  return guarded("super", async (admin) => {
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
  return guarded("super", async () => {
    const kind = categoryKindSchema.parse(kindInput);
    const ids = z.array(rowId).max(200).parse(idsInput);
    await prisma.$transaction(
      ids.map((id, position) => prisma.category.update({ where: { id, kind }, data: { position } })),
    );
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

export async function deleteCategory(idInput: string, moveToInput: string | null): Promise<ActionResult> {
  return guarded("super", async (admin) => {
    const id = rowId.parse(idInput);
    const moveTo = rowId.nullable().parse(moveToInput);
    const category = await prisma.category.findUnique({ where: { id } });
    if (!category) return fail("This category was already deleted.");
    if (isFixed(category)) return fail("The home page needs this category for its announcements.");
    if (moveTo && (moveTo === id || !(await prisma.category.count({ where: { id: moveTo, kind: category.kind } }))))
      return fail("Choose another category to move its content to.");
    try {
      await prisma.$transaction(async (tx) => {
        if (moveTo) {
          const move = { where: { categoryId: id }, data: { categoryId: moveTo } };
          await tx.article.updateMany(move);
          await tx.update.updateMany(move);
          await tx.event.updateMany(move);
        }
        await tx.category.delete({ where: { id } });
      });
    } catch (error) {
      if (isCode(error, "P2003")) return fail("Something still uses this category. Choose where to move it first.");
      throw error;
    }
    await audit(admin, "Deleted category", category.name);
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

export async function saveBranch(input: { id: string | null; values: unknown }): Promise<ActionResult> {
  return guarded("super", async (admin) => {
    const id = rowId.nullable().parse(input.id);
    const parsed = branchSchema.safeParse(input.values);
    if (!parsed.success) return invalid(parsed.error);
    const { name } = parsed.data;
    try {
      if (id) await prisma.branch.update({ where: { id }, data: parsed.data });
      else {
        const slug = slugify(name);
        if (!slug) return problem("name", "Use at least one English letter or number.");
        const taken = await prisma.branch.count({ where: { slug } });
        await prisma.branch.create({ data: { ...parsed.data, slug: taken ? `${slug}-2` : slug } });
      }
    } catch (error) {
      if (isCode(error, "P2002")) return problem("name", "There’s already a branch with this name.");
      throw error;
    }
    await audit(admin, id ? "Changed branch" : "Added branch", name);
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

export async function deleteBranch(idInput: string): Promise<ActionResult> {
  return guarded("super", async (admin) => {
    try {
      const gone = await prisma.branch.delete({ where: { id: rowId.parse(idInput) } });
      await audit(admin, "Deleted branch", gone.name);
    } catch (error) {
      if (isCode(error, "P2003"))
        return fail("This branch still has people or content. Move or delete those first.");
      throw error;
    }
    revalidatePath("/", "layout");
    return { ok: true };
  });
}
