import "server-only";
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "./prisma";
import { startOfClubDay } from "./rules";

const PUBLISHED = { status: "PUBLISHED" } as const;
const NEWEST = [{ publishedAt: "desc" }, { id: "desc" }] as const;
const ARTICLE_CARD = {
  id: true,
  title: true,
  slug: true,
  description: true,
  coverUrl: true,
  author: true,
  category: true,
  publishedAt: true,
} as const;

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
    category: filter.category,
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
  prisma.article.findFirst({ where: { ...PUBLISHED, slug: cleanSlug(slug) } }),
);

export function relatedArticles(article: { id: string; category: string }) {
  return prisma.article.findMany({
    where: { ...PUBLISHED, category: article.category, id: { not: article.id } },
    select: ARTICLE_CARD,
    orderBy: [...NEWEST],
    take: 3,
  });
}

export async function listUpdates(filter: { category?: string; page: number }) {
  const where = { ...PUBLISHED, category: filter.category };
  const [featured, items, total] = await Promise.all([
    filter.page === 1
      ? prisma.update.findMany({
          where: { ...where, isFeatured: true },
          orderBy: [...NEWEST],
        })
      : [],
    prisma.update.findMany({
      where: { ...where, isFeatured: false },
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
      orderBy: [{ startAt: past ? "desc" : "asc" }, { id: "asc" }],
      ...pageOf(filter.page),
    }),
    prisma.event.count({ where }),
  ]);
  return { items, total };
}

export const getEvent = cache((slug: string) =>
  prisma.event.findFirst({ where: { ...PUBLISHED, slug: cleanSlug(slug) } }),
);
