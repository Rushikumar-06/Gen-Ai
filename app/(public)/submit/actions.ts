"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { ANNOUNCEMENT, SUBMIT_KINDS, type SubmitKind } from "@/lib/content";
import { CHECK } from "@/lib/form";
import { fail, GONE, guarded, invalid, rowId, type ActionResult, type Failure } from "@/lib/guard";
import { withinLimit } from "@/lib/limit";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/rules";
import { kindOf, mySubmission } from "@/lib/submissions";
import { submissionSchemas } from "@/lib/validators";

async function freeSlug(title: string) {
  const slug = slugify(title);
  if (slug && !(await prisma.article.count({ where: { slug } }))) return slug;
  return `${slug.slice(0, 70) || "article"}-${randomBytes(4).toString("hex")}`;
}

const inCategory = (kind: SubmitKind, id: string) =>
  prisma.category.count({
    where: { id, kind: kind === "article" ? "ARTICLE" : "UPDATE", slug: { not: ANNOUNCEMENT } },
  });

export async function submitWork(input: {
  kind: string;
  id: string | null;
  values: unknown;
}): Promise<{ ok: true; id: string } | Failure> {
  return guarded("person", async (person) => {
    const kind = kindOf(input.kind);
    if (!kind) return GONE;
    const id = rowId.nullable().parse(input.id);
    const article = kind === "article" ? submissionSchemas.article.safeParse(input.values) : null;
    const opportunity = kind === "opportunity" ? submissionSchemas.opportunity.safeParse(input.values) : null;
    const parsed = article ?? opportunity;
    if (!parsed?.success) return parsed ? invalid(parsed.error) : GONE;
    if (!(await inCategory(kind, parsed.data.categoryId)))
      return fail(CHECK, { categoryId: "That option was removed. Choose another one." });

    const waiting = { status: "SUBMITTED" as const };
    const state = { ...waiting, submittedAt: new Date() };
    if (id) {
      const current = await mySubmission(kind, id, person.id);
      if (current?.status !== "SUBMITTED" && current?.status !== "CHANGES")
        return fail("This was already reviewed, so it can’t be changed here.");
      const where = { id, status: current.status };
      const next = current.status === "CHANGES" ? state : waiting;
      if (article?.success) await prisma.article.update({ where, data: { ...article.data, ...next } });
      if (opportunity?.success) await prisma.update.update({ where, data: { ...opportunity.data, ...next } });
      revalidatePath("/", "layout");
      return { ok: true, id };
    }

    if (!(await withinLimit("submit", person.id, 20, 24 * 60)))
      return fail("You’ve sent 20 submissions today. Send the rest tomorrow.");
    const owner = { ...state, submittedById: person.id, branchId: person.branchId };
    const saved = article?.success
      ? await prisma.article.create({
          data: { ...article.data, ...owner, author: person.name, slug: await freeSlug(article.data.title) },
        })
      : opportunity?.success
        ? await prisma.update.create({ data: { ...opportunity.data, ...owner } })
        : null;
    if (!saved) return GONE;
    revalidatePath("/", "layout");
    return { ok: true, id: saved.id };
  });
}

export async function withdraw(kindInput: string, idInput: string): Promise<ActionResult> {
  return guarded("person", async (person) => {
    const kind = kindOf(kindInput);
    if (!kind) return GONE;
    const where = {
      id: rowId.parse(idInput),
      submittedById: person.id,
      status: { in: ["SUBMITTED" as const, "CHANGES" as const, "REJECTED" as const] },
    };
    const { count } =
      SUBMIT_KINDS[kind].kind === "articles"
        ? await prisma.article.deleteMany({ where })
        : await prisma.update.deleteMany({ where });
    if (!count) return GONE;
    revalidatePath("/", "layout");
    return { ok: true };
  });
}
