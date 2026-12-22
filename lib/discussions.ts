import "server-only";
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { canModerate, homeBranch, isSuper } from "./access";
import type { Person } from "./person";
import { prisma } from "./prisma";
import { BRANCH, type BranchTag } from "./queries";

export const THREADS_PER_PAGE = 20;
export const REPLIES_PER_PAGE = 50;

const AUTHOR = {
  author: { select: { id: true, name: true, role: true, suspendedAt: true, profile: { select: { handle: true, isPublic: true } } } },
  ...BRANCH,
} as const;
const HOST = {
  article: { select: { id: true, title: true, slug: true, status: true, branchId: true, author: true } },
  event: { select: { id: true, title: true, slug: true, status: true, branchId: true, startAt: true } },
  update: { select: { id: true, title: true, status: true, branchId: true, deadline: true } },
} as const;
const COUNT = { _count: { select: { replies: { where: { hiddenAt: null } } } } } as const;

export type Author = {
  id: string;
  name: string;
  role: string;
  suspendedAt: Date | null;
  profile: { handle: string; isPublic: boolean } | null;
} | null;
export type Post = { author: Author; branch: BranchTag | null; createdAt: Date };

type Page = { id: string; title: string; status: string; branchId: string | null };
type Hosts = { article: (Page & { slug: string }) | null; event: (Page & { slug: string }) | null; update: Page | null };

export const ABOUT = {
  article: { label: "Articles", key: "articleId" },
  event: { label: "Events", key: "eventId" },
  update: { label: "Hackathons and updates", key: "updateId" },
} as const;
export type About = keyof typeof ABOUT;

export const hostOf = ({ article, event, update }: Hosts) => article ?? event ?? update;

export function subjectOf({ article, event, update }: Hosts) {
  if (article?.status === "PUBLISHED") return { title: article.title, href: `/blog/${article.slug}` };
  if (event?.status === "PUBLISHED") return { title: event.title, href: `/events/${event.slug}` };
  if (update?.status === "PUBLISHED") return { title: update.title, href: `/updates/${update.id}` };
  return null;
}

const ROW = {
  id: true,
  title: true,
  body: true,
  createdAt: true,
  lastPostAt: true,
  lockedAt: true,
  ...AUTHOR,
  ...HOST,
  ...COUNT,
} as const;

export async function listThreads(filter: { about?: About; id?: string; branch?: string; query?: string; page: number; take?: number }) {
  const { about, id, branch, query, page, take = THREADS_PER_PAGE } = filter;
  const text = query && ({ contains: query.replaceAll("\0", ""), mode: "insensitive" } as const);
  const where: Prisma.ThreadWhereInput = {
    hiddenAt: null,
    ...(about && { [ABOUT[about].key]: id ?? { not: null } }),
    ...(branch && { branch: { slug: branch } }),
    ...(text && { OR: [{ title: text }, { body: text }] }),
  };
  const [items, total] = await Promise.all([
    prisma.thread.findMany({
      where,
      select: ROW,
      orderBy: [{ lastPostAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * take,
      take,
    }),
    prisma.thread.count({ where }),
  ]);
  return { items, total };
}
export type ThreadRow = Awaited<ReturnType<typeof listThreads>>["items"][number];

export const getThread = cache(async (id: string) =>
  prisma.thread.findUnique({
    where: { id: id.replaceAll("\0", "").slice(0, 50) },
    include: { ...AUTHOR, ...HOST, ...COUNT },
  }),
);

export type ThreadDetail = NonNullable<Awaited<ReturnType<typeof getThread>>>;

export async function siblings({ id, articleId, eventId, updateId }: ThreadDetail) {
  const about = articleId ? { articleId } : eventId ? { eventId } : updateId ? { updateId } : null;
  if (!about) return [];
  return prisma.thread.findMany({
    where: { ...about, hiddenAt: null, id: { not: id } },
    select: ROW,
    orderBy: { lastPostAt: "desc" },
    take: 4,
  });
}

export function listReplies(threadId: string, page: number) {
  return prisma.reply.findMany({
    where: { threadId },
    include: AUTHOR,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    skip: (page - 1) * REPLIES_PER_PAGE,
    take: REPLIES_PER_PAGE,
  });
}

export async function findSubject(about: string) {
  const [kind, id] = about.split(":");
  const where = { id: id ?? "", status: "PUBLISHED" as const };
  const select = { id: true, title: true };
  if (kind === "article") return prisma.article.findFirst({ where, select });
  if (kind === "event") return prisma.event.findFirst({ where, select });
  if (kind === "update") return prisma.update.findFirst({ where, select });
  return null;
}

export async function listSubjects() {
  const recent = {
    where: { status: "PUBLISHED" as const },
    select: { id: true, title: true },
    orderBy: { publishedAt: "desc" as const },
    take: 50,
  };
  const [event, update, article] = await Promise.all([
    prisma.event.findMany(recent),
    prisma.update.findMany(recent),
    prisma.article.findMany(recent),
  ]);
  return { event, update, article };
}

const underMyBranch = (admin: Person): Prisma.ThreadWhereInput => {
  if (isSuper(admin)) return {};
  const branchId = homeBranch(admin);
  return {
    OR: [
      { branchId },
      { articleId: { not: null }, article: { branchId } },
      { eventId: { not: null }, event: { branchId } },
      { updateId: { not: null }, update: { branchId } },
    ],
  };
};

const repliesUnderMyBranch = (admin: Person): Prisma.ReplyWhereInput =>
  isSuper(admin) ? {} : { OR: [{ branchId: homeBranch(admin) }, { thread: underMyBranch(admin) }] };

const OPEN = { reports: { some: { resolvedAt: null } } };

export async function countReported(admin: Person) {
  const [threads, replies] = await Promise.all([
    prisma.thread.count({ where: { AND: [OPEN, underMyBranch(admin)] } }),
    prisma.reply.count({ where: { AND: [OPEN, repliesUnderMyBranch(admin)] } }),
  ]);
  return threads + replies;
}

export type Moderated = {
  kind: "thread" | "reply";
  id: string;
  threadId: string;
  title: string;
  body: string;
  hiddenAt: Date | null;
  lockedAt: Date | null;
  reports: { reason: string; createdAt: Date }[];
} & Post;

export async function listModerated(admin: Person, show: "reported" | "hidden" | "all"): Promise<Moderated[]> {
  const state = show === "reported" ? OPEN : show === "hidden" ? { hiddenAt: { not: null } } : {};
  const include = {
    ...AUTHOR,
    reports: { where: { resolvedAt: null }, select: { reason: true, createdAt: true }, orderBy: { createdAt: "asc" as const } },
  };
  const newest = { orderBy: { createdAt: "desc" as const }, take: 100 };
  const [threads, replies] = await Promise.all([
    prisma.thread.findMany({ where: { AND: [state, underMyBranch(admin)] }, include, ...newest }),
    prisma.reply.findMany({
      where: { AND: [state, repliesUnderMyBranch(admin)] },
      include: { ...include, thread: { select: { title: true } } },
      ...newest,
    }),
  ]);
  return [
    ...threads.map((thread) => ({ ...thread, kind: "thread" as const, threadId: thread.id })),
    ...replies.map(({ thread, ...reply }) => ({ ...reply, kind: "reply" as const, title: thread.title, lockedAt: null })),
  ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function findPost(kind: "thread" | "reply", id: string) {
  if (kind === "thread") {
    const thread = await prisma.thread.findUnique({ where: { id }, include: HOST });
    return thread && { ...thread, threadId: thread.id, host: hostOf(thread) };
  }
  const reply = await prisma.reply.findUnique({ where: { id }, include: { thread: { include: HOST } } });
  return reply && { ...reply, title: reply.thread.title, host: hostOf(reply.thread) };
}

export const mayModerate = (person: Person | null, branchId: string | null, host: { branchId: string | null } | null) =>
  person !== null && canModerate(person, branchId, host);
