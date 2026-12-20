import "server-only";
import { cache } from "react";
import type { Article, Event, Prisma, Project, Update } from "@/generated/prisma/client";
import { PAGES, withDefaults, type CategoryKind, type PageName, type SiteSettings } from "./content";
import { prisma } from "./prisma";
import { startOfClubDay } from "./rules";

const PUBLISHED = { status: "PUBLISHED" } as const;
const NEWEST = [{ publishedAt: "desc" }, { id: "desc" }] as const;
const CATEGORY = { category: { select: { slug: true, name: true, color: true } } } as const;
const ARTICLE_CARD = {
  id: true,
  title: true,
  slug: true,
  description: true,
  coverUrl: true,
  author: true,
  ...CATEGORY,
  publishedAt: true,
} as const;

export type CategoryTag = { slug: string; name: string; color: string };
export type WithCategory<T> = T & { category: CategoryTag };
export type ArticleCard = WithCategory<
  Pick<Article, "id" | "title" | "slug" | "description" | "coverUrl" | "author" | "publishedAt">
>;

export const PAGE_SIZE = 12;

const clean = (value: string) => value.replaceAll("\0", "");
const matches = (query: string) => ({ contains: clean(query), mode: "insensitive" }) as const;
const pageOf = (page: number) => ({ skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE });

export const getSettings = cache(async () =>
  withDefaults((await prisma.settings.findUnique({ where: { id: 1 } }))?.data as Partial<SiteSettings> | undefined),
);

export async function getPageText(page: PageName) {
  const settings = await getSettings();
  const { href, label } = PAGES[page];
  return {
    title: settings.menu.find((link) => link.href === href)?.label ?? label,
    description: settings[`${page}Intro`] || undefined,
  };
}

export const listCategories = cache((kind: CategoryKind) =>
  prisma.category.findMany({ where: { kind }, orderBy: [{ position: "asc" }, { name: "asc" }] }),
);

export async function listTopics() {
  const topics = await prisma.category.findMany({
    where: { kind: "ARTICLE", articles: { some: PUBLISHED } },
    orderBy: [{ position: "asc" }, { name: "asc" }],
    include: { _count: { select: { articles: { where: PUBLISHED } } } },
  });
  return topics.map(({ _count, ...topic }) => ({ ...topic, count: _count.articles }));
}

export const FEED_KINDS = { articles: "Articles", updates: "Updates", projects: "Projects" };
export type FeedKind = keyof typeof FEED_KINDS;
export type FeedEntry =
  | { kind: "articles"; item: ArticleCard }
  | { kind: "updates"; item: WithCategory<Update> }
  | { kind: "projects"; item: Project };

const FEED_SIZE = 10;

export async function listFeed(filter: { show?: FeedKind; before?: Date }) {
  const { show, before } = filter;
  const where = { ...PUBLISHED, publishedAt: { lt: before ?? new Date(8.64e15) } };
  const query = { where, orderBy: [...NEWEST], take: FEED_SIZE + 1 };
  const wants = (kind: FeedKind) => !show || show === kind;
  const [articles, updates, projects] = await Promise.all([
    wants("articles") ? prisma.article.findMany({ ...query, select: ARTICLE_CARD }) : [],
    wants("updates") ? prisma.update.findMany({ ...query, include: CATEGORY }) : [],
    wants("projects") ? prisma.project.findMany(query) : [],
  ]);
  const entries: FeedEntry[] = [
    ...articles.map((item) => ({ kind: "articles" as const, item })),
    ...updates.map((item) => ({ kind: "updates" as const, item })),
    ...projects.map((item) => ({ kind: "projects" as const, item })),
  ];
  const time = ({ item }: FeedEntry) => item.publishedAt?.getTime() ?? 0;
  entries.sort((a, b) => time(b) - time(a));
  const page = entries.slice(0, FEED_SIZE);
  return { entries: page, next: entries.length > FEED_SIZE ? time(page[page.length - 1]) : null };
}

export async function listArticles(filter: {
  query?: string;
  category?: string;
  author?: string;
  page: number;
}) {
  const where: Prisma.ArticleWhereInput = {
    ...PUBLISHED,
    ...(filter.category && { category: { slug: filter.category } }),
    ...(filter.author && { author: filter.author }),
    ...(filter.query && { OR: [{ title: matches(filter.query) }, { description: matches(filter.query) }] }),
  };
  const [items, total] = await Promise.all([
    prisma.article.findMany({ where, select: ARTICLE_CARD, orderBy: [...NEWEST], ...pageOf(filter.page) }),
    prisma.article.count({ where }),
  ]);
  return { items, total };
}

export const getArticle = cache((slug: string) =>
  prisma.article.findFirst({ where: { ...PUBLISHED, slug: clean(slug) }, include: CATEGORY }),
);

export async function relatedArticles(article: Pick<Article, "id" | "categoryId" | "author">) {
  return prisma.article.findMany({
    where: {
      ...PUBLISHED,
      id: { not: article.id },
      OR: [{ categoryId: article.categoryId }, { author: article.author }],
    },
    select: ARTICLE_CARD,
    orderBy: [...NEWEST],
    take: 3,
  });
}

export const countByAuthor = (author: string) => prisma.article.count({ where: { ...PUBLISHED, author } });

export async function listUpdates(filter: { category?: string; page: number }) {
  const where = { ...PUBLISHED, ...(filter.category && { category: { slug: filter.category } }) };
  const [featured, items, total] = await Promise.all([
    filter.page === 1
      ? prisma.update.findMany({
          where: { ...where, isFeatured: true },
          include: CATEGORY,
          orderBy: [...NEWEST],
        })
      : [],
    prisma.update.findMany({
      where: { ...where, isFeatured: false },
      include: CATEGORY,
      orderBy: [...NEWEST],
      ...pageOf(filter.page),
    }),
    prisma.update.count({ where: { ...where, isFeatured: false } }),
  ]);
  return { featured, items, total };
}

export function nextDeadlines(now: Date) {
  return prisma.update.findMany({
    where: { ...PUBLISHED, deadline: { gte: now } },
    include: CATEGORY,
    orderBy: { deadline: "asc" },
    take: 4,
  });
}

const eventDates = (past: boolean, now: Date): Prisma.EventWhereInput => {
  const today = startOfClubDay(now);
  return {
    OR: past
      ? [{ endAt: { lt: now } }, { endAt: null, startAt: { lt: today } }]
      : [{ endAt: { gte: now } }, { endAt: null, startAt: { gte: today } }],
  };
};

export async function listEvents(filter: { past: boolean; category?: string; page: number; now: Date }) {
  const { past, now } = filter;
  const where: Prisma.EventWhereInput = {
    ...PUBLISHED,
    ...(filter.category && { category: { slug: filter.category } }),
    ...eventDates(past, now),
  };
  const [items, total] = await Promise.all([
    prisma.event.findMany({
      where,
      include: CATEGORY,
      orderBy: [{ startAt: past ? "desc" : "asc" }, { id: "asc" }],
      ...pageOf(filter.page),
    }),
    prisma.event.count({ where }),
  ]);
  return { items, total };
}

export async function nextEvent(now: Date): Promise<WithCategory<Event> | null> {
  const find = (startAt: Prisma.DateTimeFilter) =>
    prisma.event.findFirst({
      where: { ...PUBLISHED, startAt, ...eventDates(false, now) },
      include: CATEGORY,
      orderBy: { startAt: "asc" },
    });
  return (await find({ gte: now })) ?? find({ lt: now });
}

export const getEvent = cache((slug: string) =>
  prisma.event.findFirst({ where: { ...PUBLISHED, slug: clean(slug) }, include: CATEGORY }),
);

export async function listProjects(page: number) {
  const [items, total] = await Promise.all([
    prisma.project.findMany({ where: PUBLISHED, orderBy: [...NEWEST], ...pageOf(page) }),
    prisma.project.count({ where: PUBLISHED }),
  ]);
  return { items, total };
}

export const getProject = cache((slug: string) =>
  prisma.project.findFirst({ where: { ...PUBLISHED, slug: clean(slug) } }),
);

export function listMembers(take?: number) {
  return prisma.member.findMany({ where: PUBLISHED, orderBy: [{ position: "asc" }, { name: "asc" }], take });
}

export type SearchResult = { kind: string; title: string; detail: string; href: string };

export async function searchSite(input: string, take: number): Promise<SearchResult[]> {
  const query = clean(input).trim().slice(0, 100);
  if (query.length < 2) return [];
  const text = matches(query);
  const common = { title: text, description: text };
  const any = (fields: Record<string, typeof text>) => Object.entries(fields).map(([key, value]) => ({ [key]: value }));
  const page = { orderBy: [...NEWEST], take };
  const [articles, events, projects, updates, members] = await Promise.all([
    prisma.article.findMany({
      where: { ...PUBLISHED, OR: any({ ...common, body: text, author: text }) },
      select: { title: true, slug: true, author: true },
      ...page,
    }),
    prisma.event.findMany({
      where: { ...PUBLISHED, OR: any({ ...common, venue: text }) },
      select: { title: true, slug: true, ...CATEGORY },
      ...page,
    }),
    prisma.project.findMany({
      where: { ...PUBLISHED, OR: any({ ...common, builders: text }) },
      select: { title: true, slug: true, builders: true },
      ...page,
    }),
    prisma.update.findMany({
      where: { ...PUBLISHED, OR: any({ ...common, source: text }) },
      select: { title: true, externalUrl: true, source: true },
      ...page,
    }),
    prisma.member.findMany({
      where: { ...PUBLISHED, OR: any({ name: text, role: text }) },
      select: { name: true, role: true },
      orderBy: { position: "asc" },
      take,
    }),
  ]);
  return [
    ...articles.map((item) => ({
      kind: "Articles",
      title: item.title,
      detail: `By ${item.author}`,
      href: `/blog/${item.slug}`,
    })),
    ...events.map((item) => ({
      kind: "Events",
      title: item.title,
      detail: item.category.name,
      href: `/events/${item.slug}`,
    })),
    ...projects.map((item) => ({
      kind: "Projects",
      title: item.title,
      detail: `Built by ${item.builders}`,
      href: `/projects/${item.slug}`,
    })),
    ...updates.map((item) => ({
      kind: "Updates",
      title: item.title,
      detail: `From ${item.source}`,
      href: item.externalUrl,
    })),
    ...members.map((item) => ({ kind: "Team", title: item.name, detail: item.role, href: "/about" })),
  ];
}

export async function listAddresses() {
  const query = { where: PUBLISHED, select: { slug: true, updatedAt: true }, orderBy: [...NEWEST], take: 15_000 };
  const [articles, events, projects] = await Promise.all([
    prisma.article.findMany(query),
    prisma.event.findMany(query),
    prisma.project.findMany(query),
  ]);
  return { articles, events, projects };
}

export function latestForReaders() {
  return prisma.article.findMany({ where: PUBLISHED, include: CATEGORY, orderBy: [...NEWEST], take: 30 });
}
