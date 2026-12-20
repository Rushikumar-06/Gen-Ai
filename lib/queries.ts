import "server-only";
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { withDefaults, type CategoryKind, type SiteSettings } from "./content";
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

export const getSettings = cache(async () =>
  withDefaults((await prisma.settings.findUnique({ where: { id: 1 } }))?.data as Partial<SiteSettings> | undefined),
);

export const listCategories = cache((kind: CategoryKind) =>
  prisma.category.findMany({ where: { kind }, orderBy: [{ position: "asc" }, { name: "asc" }] }),
);

export const PAGE_SIZE = 12;

const cleanSlug = (slug: string) => slug.replaceAll("\0", "");

const pageOf = (page: number) => ({
  skip: (page - 1) * PAGE_SIZE,
  take: PAGE_SIZE,
});

export async function listArticles(filter: {
  query: string;
  category?: string;
  page: number;
}) {
  const contains = { contains: filter.query, mode: "insensitive" } as const;
  const where = {
    ...PUBLISHED,
    ...(filter.category && { category: { slug: filter.category } }),
    ...(filter.query && { OR: [{ title: contains }, { description: contains }] }),
  };
  const [items, total] = await Promise.all([
    prisma.article.findMany({
      where,
      select: ARTICLE_CARD,
      orderBy: [...NEWEST],
      ...pageOf(filter.page),
    }),
    prisma.article.count({ where }),
  ]);
  return { items, total };
}

export const getArticle = cache((slug: string) =>
  prisma.article.findFirst({ where: { ...PUBLISHED, slug: cleanSlug(slug) }, include: CATEGORY }),
);

export function relatedArticles(article: { id: string; categoryId: string }) {
  return prisma.article.findMany({
    where: { ...PUBLISHED, categoryId: article.categoryId, id: { not: article.id } },
    select: ARTICLE_CARD,
    orderBy: [...NEWEST],
    take: 3,
  });
}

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

export async function listEvents(filter: { past: boolean; page: number; now: Date }) {
  const { past, now } = filter;
  const today = startOfClubDay(now);
  const where: Prisma.EventWhereInput = {
    ...PUBLISHED,
    OR: past
      ? [{ endAt: { lt: now } }, { endAt: null, startAt: { lt: today } }]
      : [{ endAt: { gte: now } }, { endAt: null, startAt: { gte: today } }],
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

export const getEvent = cache((slug: string) =>
  prisma.event.findFirst({ where: { ...PUBLISHED, slug: cleanSlug(slug) }, include: CATEGORY }),
);

export function listProjects(take?: number) {
  return prisma.project.findMany({ where: PUBLISHED, orderBy: [...NEWEST], take });
}

export const getProject = cache((slug: string) =>
  prisma.project.findFirst({ where: { ...PUBLISHED, slug: cleanSlug(slug) } }),
);

export function listMembers(take?: number) {
  return prisma.member.findMany({ where: PUBLISHED, orderBy: [{ position: "asc" }, { name: "asc" }], take });
}
