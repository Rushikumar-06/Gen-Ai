import "server-only";
import { cache } from "react";
import type { Article, Event, Prisma } from "@/generated/prisma/client";
import { ANNOUNCEMENT, PAGES, withDefaults, type CategoryKind, type PageName, type SiteSettings } from "./content";
import { prisma } from "./prisma";
import { startOfClubDay } from "./rules";

export const FORMER = "Former member";

const PUBLISHED = { status: "PUBLISHED" } as const;
const NEWEST = [{ publishedAt: "desc" }, { id: "desc" }] as const;
export const BRANCH = { branch: { select: { slug: true, name: true, college: true, color: true } } } as const;
const LABELS = { category: { select: { slug: true, name: true, color: true } }, ...BRANCH } as const;
const WRITER = { submittedBy: { select: { suspendedAt: true, profile: { select: { handle: true, isPublic: true } } } } } as const;
const ARTICLE_CARD = {
  id: true,
  title: true,
  slug: true,
  description: true,
  coverUrl: true,
  author: true,
  ...LABELS,
  ...WRITER,
  publishedAt: true,
} as const;

export type CategoryTag = { slug: string; name: string; color: string };
export type BranchTag = { slug: string; name: string; college: string; color: string };
export type WithBranch<T> = T & { branch: BranchTag | null };
export type WithCategory<T> = WithBranch<T> & { category: CategoryTag };
export type WithPhoto<T> = T & { photo: string };
export type Writer = { submittedBy?: { suspendedAt: Date | null; profile: { handle: string; isPublic: boolean } | null } | null };
export type ArticleCard = WithPhoto<
  WithCategory<Pick<Article, "id" | "title" | "slug" | "description" | "coverUrl" | "author" | "publishedAt">> & Writer
>;

export const PAGE_SIZE = 12;

const clean = (value: string) => value.replaceAll("\0", "");
const matches = (query: string) => ({ contains: clean(query), mode: "insensitive" }) as const;
const pageOf = (page: number) => ({ skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE });

type Place = { branch?: string; only?: boolean };
const placedIn = ({ branch, only }: Place) => {
  if (!branch) return {};
  const own = { branch: { slug: branch } };
  return only ? own : { AND: [{ OR: [{ branchId: null }, own] }] };
};

const IDS = { select: { id: true }, orderBy: [{ createdAt: "asc" as const }, { id: "asc" as const }] };
const STOCK = {
  articles: { count: 12, ids: () => prisma.article.findMany(IDS) },
  events: { count: 8, ids: () => prisma.event.findMany(IDS) },
  projects: { count: 8, ids: () => prisma.project.findMany(IDS) },
};
const placeOf = cache(async (kind: keyof typeof STOCK) => new Map((await STOCK[kind].ids()).map(({ id }, i) => [id, i])));

export async function withPhotos<T extends { id: string; coverUrl?: string | null; posterUrl?: string | null }>(
  kind: keyof typeof STOCK,
  items: T[],
): Promise<WithPhoto<T>[]> {
  const own = items.map(({ coverUrl, posterUrl }) => coverUrl || posterUrl);
  const places = own.every(Boolean) ? null : await placeOf(kind);
  return items.map((item, i) => ({
    ...item,
    photo: own[i] || `/photos/${kind}-${((places?.get(item.id) ?? 0) % STOCK[kind].count) + 1}`,
  }));
}
const withPhoto = async <T extends { id: string }>(kind: keyof typeof STOCK, item: T | null) =>
  item && (await withPhotos(kind, [item]))[0];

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

export async function listArticles(
  filter: Place & { query?: string; category?: string; author?: string; page: number },
) {
  const where: Prisma.ArticleWhereInput = {
    ...PUBLISHED,
    ...placedIn(filter),
    ...(filter.category && { category: { slug: filter.category } }),
    ...(filter.author && { author: filter.author }),
    ...(filter.query && { OR: [{ title: matches(filter.query) }, { description: matches(filter.query) }] }),
  };
  const [items, total] = await Promise.all([
    prisma.article.findMany({ where, select: ARTICLE_CARD, orderBy: [...NEWEST], ...pageOf(filter.page) }),
    prisma.article.count({ where }),
  ]);
  return { items: await withPhotos("articles", items), total };
}

export const getArticle = cache(async (slug: string) =>
  withPhoto(
    "articles",
    await prisma.article.findFirst({ where: { ...PUBLISHED, slug: clean(slug) }, include: { ...LABELS, ...WRITER } }),
  ),
);

export async function relatedArticles(article: Pick<Article, "id" | "categoryId" | "author">) {
  const items = await prisma.article.findMany({
    where: {
      ...PUBLISHED,
      id: { not: article.id },
      OR: [{ categoryId: article.categoryId }, { author: article.author }],
    },
    select: ARTICLE_CARD,
    orderBy: [...NEWEST],
    take: 3,
  });
  return withPhotos("articles", items);
}

export const countByAuthor = (author: string) => prisma.article.count({ where: { ...PUBLISHED, author } });

export async function listUpdates(filter: Place & { category?: string; page: number }) {
  const where = {
    ...PUBLISHED,
    ...placedIn(filter),
    ...(filter.category && { category: { slug: filter.category } }),
  };
  const [featured, items, total] = await Promise.all([
    filter.page === 1
      ? prisma.update.findMany({
          where: { ...where, isFeatured: true },
          include: LABELS,
          orderBy: [...NEWEST],
        })
      : [],
    prisma.update.findMany({
      where: { ...where, isFeatured: false },
      include: LABELS,
      orderBy: [...NEWEST],
      ...pageOf(filter.page),
    }),
    prisma.update.count({ where: { ...where, isFeatured: false } }),
  ]);
  return { featured, items, total };
}

export const getUpdate = cache((id: string) =>
  prisma.update.findFirst({ where: { ...PUBLISHED, id: clean(id) }, include: LABELS }),
);

export function nextDeadlines(now: Date, place: Place = {}) {
  return prisma.update.findMany({
    where: { ...PUBLISHED, ...placedIn(place), deadline: { gte: now } },
    include: LABELS,
    orderBy: { deadline: "asc" },
    take: 4,
  });
}

export function latestAnnouncements(place: Place, take: number) {
  return prisma.update.findMany({
    where: { ...PUBLISHED, ...placedIn(place), category: { slug: ANNOUNCEMENT } },
    include: LABELS,
    orderBy: [...NEWEST],
    take,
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

export async function listEvents(filter: Place & { past: boolean; category?: string; page: number; now: Date }) {
  const { past, now } = filter;
  const where: Prisma.EventWhereInput = {
    ...PUBLISHED,
    ...placedIn(filter),
    ...(filter.category && { category: { slug: filter.category } }),
    ...eventDates(past, now),
  };
  const [items, total] = await Promise.all([
    prisma.event.findMany({
      where,
      include: LABELS,
      orderBy: [{ startAt: past ? "desc" : "asc" }, { id: "asc" }],
      ...pageOf(filter.page),
    }),
    prisma.event.count({ where }),
  ]);
  return { items: await withPhotos("events", items), total };
}

export async function nextEvent(now: Date, place: Place = {}): Promise<WithPhoto<WithCategory<Event>> | null> {
  const find = (startAt: Prisma.DateTimeFilter) =>
    prisma.event.findFirst({
      where: { ...PUBLISHED, ...placedIn(place), startAt, ...eventDates(false, now) },
      include: LABELS,
      orderBy: { startAt: "asc" },
    });
  return withPhoto("events", (await find({ gte: now })) ?? (await find({ lt: now })));
}

export const getEvent = cache(async (slug: string) =>
  withPhoto(
    "events",
    await prisma.event.findFirst({ where: { ...PUBLISHED, slug: clean(slug) }, include: LABELS }),
  ),
);

export async function listProjects({ page, ...place }: Place & { page: number }) {
  const where = { ...PUBLISHED, ...placedIn(place) };
  const [items, total] = await Promise.all([
    prisma.project.findMany({ where, include: BRANCH, orderBy: [...NEWEST], ...pageOf(page) }),
    prisma.project.count({ where }),
  ]);
  return { items: await withPhotos("projects", items), total };
}

export const getProject = cache(async (slug: string) =>
  withPhoto("projects", await prisma.project.findFirst({ where: { ...PUBLISHED, slug: clean(slug) }, include: BRANCH })),
);

export function listMembers({ take, ...place }: Place & { take?: number } = {}) {
  return prisma.member.findMany({
    where: { ...PUBLISHED, ...placedIn(place) },
    include: BRANCH,
    orderBy: [{ position: "asc" }, { name: "asc" }],
    take,
  });
}

export const listBranches = cache(() => prisma.branch.findMany({ orderBy: [{ college: "asc" }, { name: "asc" }] }));

const ACTIVE_STUDENT = { role: "STUDENT", suspendedAt: null } as const;

export function branchesAtWork(now: Date) {
  return prisma.branch.findMany({
    orderBy: [{ college: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { people: { where: ACTIVE_STUDENT } } },
      events: {
        where: { ...PUBLISHED, ...eventDates(false, now) },
        orderBy: { startAt: "asc" },
        take: 1,
        select: { title: true, slug: true, startAt: true, endAt: true },
      },
    },
  });
}
export type BranchAtWork = Awaited<ReturnType<typeof branchesAtWork>>[number];

export const getBranch = cache((slug: string) =>
  prisma.branch.findUnique({
    where: { slug: clean(slug) },
    include: { _count: { select: { people: { where: ACTIVE_STUDENT } } } },
  }),
);

const PROFILE_CARD = {
  handle: true,
  headline: true,
  skills: true,
  person: { select: { name: true, ...BRANCH } },
} as const;
const VISIBLE_PROFILE = { isPublic: true, person: { suspendedAt: null } } as const;

export async function listStudents({ query, page, take = PAGE_SIZE * 2, ...place }: Place & { query?: string; page: number; take?: number }) {
  const like = `%${clean(query ?? "").replace(/[\\%_]/g, "\\$&")}%`;
  const skilled = query
    ? await prisma.$queryRaw<{ personId: string }[]>`
        SELECT "personId" FROM "Profile"
        WHERE "isPublic" AND EXISTS (SELECT 1 FROM unnest("skills") AS skill WHERE skill ILIKE ${like})
        LIMIT 1000`
    : [];
  const where: Prisma.ProfileWhereInput = {
    ...VISIBLE_PROFILE,
    person: { suspendedAt: null, ...(place.branch && { branch: { slug: place.branch } }) },
    ...(query && {
      OR: [
        { personId: { in: skilled.map(({ personId }) => personId) } },
        { headline: matches(query) },
        { person: { name: matches(query) } },
      ],
    }),
  };
  const [items, total] = await Promise.all([
    prisma.profile.findMany({
      where,
      select: PROFILE_CARD,
      orderBy: [{ updatedAt: "desc" }, { personId: "asc" }],
      skip: (page - 1) * take,
      take,
    }),
    prisma.profile.count({ where }),
  ]);
  return { items, total };
}
export type StudentCard = Awaited<ReturnType<typeof listStudents>>["items"][number];

export const getStudent = cache(async (handle: string) => {
  const profile = await prisma.profile.findFirst({
    where: { ...VISIBLE_PROFILE, handle: clean(handle) },
    include: { person: { select: { id: true, name: true, role: true, ...BRANCH } } },
  });
  if (!profile) return null;
  const { id } = profile.person;
  const [articles, events] = await Promise.all([
    prisma.article.findMany({
      where: { ...PUBLISHED, submittedById: id },
      select: ARTICLE_CARD,
      orderBy: [...NEWEST],
      take: 6,
    }),
    prisma.event.findMany({
      where: { ...PUBLISHED, registrations: { some: { personId: id, attendedAt: { not: null } } } },
      select: { title: true, slug: true, startAt: true },
      orderBy: { startAt: "desc" },
      take: 12,
    }),
  ]);
  return { ...profile, articles: await withPhotos("articles", articles), events };
});

export type SearchResult = { kind: string; title: string; detail: string; href: string };

export async function searchSite(input: string, take: number): Promise<SearchResult[]> {
  const query = clean(input).trim().slice(0, 100);
  if (query.length < 2) return [];
  const text = matches(query);
  const common = { title: text, description: text };
  const any = (fields: Record<string, typeof text>) => Object.entries(fields).map(([key, value]) => ({ [key]: value }));
  const page = { orderBy: [...NEWEST], take };
  const [articles, events, projects, updates, threads, students, branches, members] = await Promise.all([
    prisma.article.findMany({
      where: { ...PUBLISHED, OR: any({ ...common, body: text, author: text }) },
      select: { title: true, slug: true, author: true },
      ...page,
    }),
    prisma.event.findMany({
      where: { ...PUBLISHED, OR: any({ ...common, venue: text }) },
      select: { title: true, slug: true, ...LABELS },
      ...page,
    }),
    prisma.project.findMany({
      where: { ...PUBLISHED, OR: any({ ...common, builders: text }) },
      select: { title: true, slug: true, builders: true },
      ...page,
    }),
    prisma.update.findMany({
      where: { ...PUBLISHED, OR: any({ ...common, source: text }) },
      select: { id: true, title: true, source: true, ...LABELS },
      ...page,
    }),
    prisma.thread.findMany({
      where: { hiddenAt: null, OR: any({ title: text, body: text }) },
      select: { id: true, title: true, author: { select: { name: true } } },
      orderBy: { lastPostAt: "desc" },
      take,
    }),
    listStudents({ query, page: 1, take }),
    prisma.branch.findMany({
      where: { OR: any({ name: text, college: text }) },
      orderBy: [{ college: "asc" }, { name: "asc" }],
      take,
    }),
    prisma.member.findMany({
      where: { ...PUBLISHED, OR: any({ name: text, role: text }) },
      select: { name: true, role: true },
      orderBy: { position: "asc" },
      take,
    }),
  ]);
  return [
    ...events.map((item) => ({
      kind: "Events",
      title: item.title,
      detail: [item.category.name, item.branch?.name].filter(Boolean).join(", "),
      href: `/events/${item.slug}`,
    })),
    ...articles.map((item) => ({
      kind: "Articles",
      title: item.title,
      detail: `By ${item.author}`,
      href: `/blog/${item.slug}`,
    })),
    ...updates.map((item) => ({
      kind: "Updates",
      title: item.title,
      detail: item.source ? `From ${item.source}` : item.category.name,
      href: `/updates/${item.id}`,
    })),
    ...threads.map((item) => ({
      kind: "Discussions",
      title: item.title,
      detail: `Started by ${item.author?.name ?? FORMER}`,
      href: `/discussions/${item.id}`,
    })),
    ...students.items.map(({ handle, headline, person }) => ({
      kind: "Students",
      title: person.name,
      detail: headline ?? person.branch?.name ?? "",
      href: `/students/${handle}`,
    })),
    ...projects.map((item) => ({
      kind: "Projects",
      title: item.title,
      detail: `Built by ${item.builders}`,
      href: `/projects/${item.slug}`,
    })),
    ...branches.map(({ name, college, slug }) => ({ kind: "Branches", title: name, detail: college, href: `/branches/${slug}` })),
    ...members.map((item) => ({ kind: "Team", title: item.name, detail: item.role, href: "/about" })),
  ];
}

export async function listAddresses() {
  const newest = { orderBy: [...NEWEST], take: 8_000 };
  const query = { where: PUBLISHED, select: { slug: true, updatedAt: true }, ...newest };
  const [articles, events, projects, updates, threads, students, branches] = await Promise.all([
    prisma.article.findMany(query),
    prisma.event.findMany(query),
    prisma.project.findMany(query),
    prisma.update.findMany({ where: PUBLISHED, select: { id: true, updatedAt: true }, ...newest }),
    prisma.thread.findMany({
      where: { hiddenAt: null },
      select: { id: true, lastPostAt: true },
      orderBy: { lastPostAt: "desc" },
      take: 8_000,
    }),
    prisma.profile.findMany({ where: VISIBLE_PROFILE, select: { handle: true, updatedAt: true }, take: 8_000 }),
    listBranches(),
  ]);
  return { articles, events, projects, updates, threads, students, branches };
}

export function latestForReaders() {
  return prisma.article.findMany({ where: PUBLISHED, include: LABELS, orderBy: [...NEWEST], take: 30 });
}
