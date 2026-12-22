"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { ANNOUNCEMENT, type SubmitKind } from "@/lib/content";
import { CHECK } from "@/lib/form";
import { fail, GONE, guarded, invalid, rowId, type ActionResult, type Failure } from "@/lib/guard";
import { dropCover } from "@/lib/images";
import { withinLimit } from "@/lib/limit";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/rules";
import { kindOf, mySubmission } from "@/lib/submissions";
import { submissionSchemas } from "@/lib/validators";

async function freeSlug(kind: "article" | "project", title: string) {
  const slug = slugify(title);
  const where = { slug };
  const taken = kind === "article" ? prisma.article.count({ where }) : prisma.project.count({ where });
  if (slug && !(await taken)) return slug;
  return `${slug.slice(0, 70) || kind}-${randomBytes(4).toString("hex")}`;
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
    const project = kind === "project" ? submissionSchemas.project.safeParse(input.values) : null;
    const parsed = article ?? opportunity ?? project;
    if (!parsed?.success) return parsed ? invalid(parsed.error) : GONE;
    const current = id ? await mySubmission(kind, id, person.id) : null;
    const before = current && "coverUrl" in current ? current.coverUrl : null;
    const cover = "coverUrl" in parsed.data ? parsed.data.coverUrl : null;
    if (cover && cover !== before && !(await prisma.image.count({ where: { url: cover, uploadedById: person.id } })))
      return fail(CHECK, { coverUrl: "That image is no longer here. Upload it again." });
    if ("categoryId" in parsed.data && !(await inCategory(kind, parsed.data.categoryId)))
      return fail(CHECK, { categoryId: "That option was removed. Choose another one." });

    const waiting = { status: "SUBMITTED" as const };
    const state = { ...waiting, submittedAt: new Date() };
    if (id) {
      if (current?.status !== "SUBMITTED" && current?.status !== "CHANGES")
        return fail("This was already reviewed, so it can’t be changed here.");
      const where = { id, status: current.status };
      const next = current.status === "CHANGES" ? state : waiting;
      if (article?.success) await prisma.article.update({ where, data: { ...article.data, ...next } });
      if (opportunity?.success) await prisma.update.update({ where, data: { ...opportunity.data, ...next } });
      if (project?.success) await prisma.project.update({ where, data: { ...project.data, ...next } });
      if (before !== cover) await dropCover(before, person.id);
      revalidatePath("/", "layout");
      return { ok: true, id };
    }

    if (!(await withinLimit("submit", person.id, 20, 24 * 60)))
      return fail("You’ve sent 20 submissions today. Send the rest tomorrow.");
    const owner = { ...state, submittedById: person.id, branchId: person.branchId };
    const saved = article?.success
      ? await prisma.article.create({
          data: { ...article.data, ...owner, author: person.name, slug: await freeSlug("article", article.data.title) },
        })
      : opportunity?.success
        ? await prisma.update.create({ data: { ...opportunity.data, ...owner } })
        : project?.success
          ? await prisma.project.create({
              data: { ...project.data, ...owner, slug: await freeSlug("project", project.data.title) },
            })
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
    const item = await mySubmission(kind, where.id, person.id);
    const { count } =
      kind === "article"
        ? await prisma.article.deleteMany({ where })
        : kind === "project"
          ? await prisma.project.deleteMany({ where })
          : await prisma.update.deleteMany({ where });
    if (!count) return GONE;
    if (item && "coverUrl" in item) await dropCover(item.coverUrl, person.id);
    revalidatePath("/", "layout");
    return { ok: true };
  });
}
