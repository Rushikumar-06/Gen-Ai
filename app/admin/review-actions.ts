"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { audit, withinReach } from "@/lib/admin";
import type { SubmitKind } from "@/lib/content";
import { CHECK } from "@/lib/form";
import { fail, GONE, guarded, rowId, type ActionResult } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { canReview, IN_REVIEW, kindOf } from "@/lib/submissions";
import { noteSchema } from "@/lib/validators";

const TEXT = { PUBLISHED: "Published", CHANGES: "Asked for changes to", REJECTED: "Declined" };

export async function review(input: {
  kind: string;
  id: string;
  version: string;
  decision: string;
  note: string;
}): Promise<ActionResult> {
  return guarded("staff", async (admin) => {
    const kind = kindOf(input.kind);
    if (!kind || !canReview(admin, kind)) return GONE;
    const decision = z.enum(["PUBLISHED", "CHANGES", "REJECTED"]).parse(input.decision);
    const note = decision === "PUBLISHED" ? null : noteSchema.safeParse(input.note);
    if (note && !note.success) return fail(CHECK, { note: "Tell the student why, so they know what to do next." });
    const where = {
      id: rowId.parse(input.id),
      status: { in: IN_REVIEW },
      updatedAt: z.coerce.date().parse(input.version),
      ...withinReach(admin),
    };
    const data = {
      status: decision,
      reviewNote: note?.data ?? null,
      ...(decision === "PUBLISHED" && { publishedAt: new Date() }),
    };
    const { count } =
      kind === "article"
        ? await prisma.article.updateMany({ where, data })
        : kind === "project"
          ? await prisma.project.updateMany({ where, data })
          : await prisma.update.updateMany({ where, data });
    if (!count) return fail("This changed since you opened it. Reload the page to see the latest version.");
    await audit(admin, `${TEXT[decision]} a submission:`, await titleOf(kind, where.id));
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

async function titleOf(kind: SubmitKind, id: string) {
  const query = { where: { id }, select: { title: true } };
  const item =
    kind === "article"
      ? await prisma.article.findUnique(query)
      : kind === "project"
        ? await prisma.project.findUnique(query)
        : await prisma.update.findUnique(query);
  return item?.title ?? "";
}
