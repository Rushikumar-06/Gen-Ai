"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { audit } from "@/lib/admin";
import { ABOUT, findPost, findSubject, mayModerate, REPLIES_PER_PAGE, type About } from "@/lib/discussions";
import { CHECK, problems, read, type FormState } from "@/lib/form";
import { fail, GONE, guarded, isCode, NOT_YOURS, rowId, type ActionResult } from "@/lib/guard";
import { withinLimit } from "@/lib/limit";
import { getPerson } from "@/lib/person";
import { prisma } from "@/lib/prisma";
import { replySchema, reportSchema, threadSchema } from "@/lib/validators";

const SIGN_IN = "You’re signed out. Sign in again, then post this.";
const BUSY = "Something went wrong on our side. Your post wasn’t sent; try again.";
const kindSchema = z.enum(["thread", "reply"]);

export async function startThread(about: string | null, _: FormState, form: FormData): Promise<FormState> {
  const values = read(form, 6000);
  const person = await getPerson();
  if (!person) return { error: SIGN_IN, values };
  const parsed = threadSchema.safeParse(values);
  if (!parsed.success) return { error: CHECK, fields: problems(parsed.error), values };
  let id: string;
  try {
    const topic = about ?? values.about ?? "";
    const subject = await findSubject(topic);
    if (!subject) return { error: CHECK, fields: { about: "Choose what this is about." }, values };
    if (!(await withinLimit("thread", person.id, 10, 60)))
      return { error: "That’s a lot of new discussions. Wait an hour, then start another.", values };
    const { key } = ABOUT[topic.split(":")[0] as About];
    const thread = await prisma.thread.create({
      data: { ...parsed.data, authorId: person.id, branchId: person.branchId, [key]: subject.id },
    });
    id = thread.id;
  } catch (error) {
    console.error(error);
    return { error: BUSY, values };
  }
  revalidatePath("/", "layout");
  redirect(`/discussions/${id}`);
}

export async function postReply(threadId: string, _: FormState, form: FormData): Promise<FormState> {
  const values = read(form, 6000);
  const person = await getPerson();
  if (!person) return { error: SIGN_IN, values };
  const parsed = replySchema.safeParse(values);
  if (!parsed.success) return { error: CHECK, fields: problems(parsed.error), values };
  try {
    if (!(await withinLimit("reply", person.id, 60, 60)))
      return { error: "That’s a lot of replies. Wait an hour, then post this.", values };
    const now = new Date();
    const { count } = await prisma.thread.updateMany({
      where: { id: rowId.parse(threadId), hiddenAt: null, lockedAt: null },
      data: { lastPostAt: now },
    });
    if (!count) return { error: "This discussion is closed to new replies.", values };
    await prisma.reply.create({
      data: { ...parsed.data, threadId, authorId: person.id, branchId: person.branchId, createdAt: now },
    });
    const pages = Math.ceil((await prisma.reply.count({ where: { threadId } })) / REPLIES_PER_PAGE);
    refresh();
    return { sent: true, goTo: pages > 1 ? `/discussions/${threadId}?page=${pages}` : `/discussions/${threadId}` };
  } catch (error) {
    console.error(error);
    return { error: BUSY, values };
  }
}

export async function report(kindInput: string, idInput: string, input: unknown): Promise<ActionResult> {
  return guarded("person", async (person) => {
    const kind = kindSchema.parse(kindInput);
    const { reason } = reportSchema.parse(input);
    const post = await findPost(kind, rowId.parse(idInput));
    if (!post || post.hiddenAt) return GONE;
    if (post.authorId === person.id) return fail("This is your own post. You can delete it instead.");
    if (!(await withinLimit("report", person.id, 20, 60))) return fail("That’s a lot of reports. Wait an hour, then try again.");
    try {
      await prisma.report.create({
        data: { reason, reporterId: person.id, ...(kind === "thread" ? { threadId: post.id } : { replyId: post.id }) },
      });
    } catch (error) {
      if (!isCode(error, "P2002")) throw error;
    }
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

export async function deleteMyPost(kindInput: string, idInput: string): Promise<ActionResult> {
  return guarded("person", async (person) => {
    const kind = kindSchema.parse(kindInput);
    const where = { id: rowId.parse(idInput), authorId: person.id };
    const { count } =
      kind === "reply"
        ? await prisma.reply.deleteMany({ where })
        : await prisma.thread.deleteMany({ where: { ...where, replies: { none: {} } } });
    if (!count) return fail(kind === "thread" ? "Others have replied, so only staff can remove this now." : GONE.error);
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

const DECISIONS = {
  hide: { data: () => ({ hiddenAt: new Date() }), text: "Hid" },
  show: { data: () => ({ hiddenAt: null }), text: "Showed again" },
  lock: { data: () => ({ lockedAt: new Date() }), text: "Locked" },
  unlock: { data: () => ({ lockedAt: null }), text: "Unlocked" },
  keep: { data: () => null, text: "Kept" },
};
export type Decision = keyof typeof DECISIONS;

export async function moderate(kindInput: string, idInput: string, decisionInput: string): Promise<ActionResult> {
  return guarded("staff", async (admin) => {
    const kind = kindSchema.parse(kindInput);
    const decision = z.enum(Object.keys(DECISIONS) as [Decision]).parse(decisionInput);
    const post = await findPost(kind, rowId.parse(idInput));
    if (!post) return GONE;
    if (!mayModerate(admin, post.branchId, post.host)) return NOT_YOURS;
    const { id } = post;
    const data = DECISIONS[decision].data();
    if (kind === "reply" && data && "lockedAt" in data) return fail("Only a whole discussion can be locked.");
    if (data && kind === "thread") await prisma.thread.update({ where: { id }, data });
    if (data && kind === "reply") await prisma.reply.update({ where: { id }, data });
    if (decision === "hide" || decision === "keep")
      await prisma.report.updateMany({
        where: { resolvedAt: null, ...(kind === "thread" ? { threadId: id } : { replyId: id }) },
        data: { resolvedAt: new Date() },
      });
    await audit(admin, `${DECISIONS[decision].text} a ${kind === "thread" ? "discussion" : "reply in"}:`, post.title);
    revalidatePath("/", "layout");
    return { ok: true };
  });
}
