import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";
import { FIELDS, KINDS, type Kind } from "./content";
import { prisma } from "./prisma";
import { toInputValue } from "./rules";

export type FormValues = Record<string, string | boolean>;

export const getAdmin = cache(async () => {
  const id = (await auth())?.user?.id;
  if (!id) return null;
  return prisma.admin.findUnique({
    where: { id },
    select: { id: true, name: true, email: true },
  });
});

export async function requireAdmin() {
  return (await getAdmin()) ?? redirect("/admin/login");
}

export function parseKind(value: string): Kind {
  return KINDS.find((kind) => kind === value) ?? notFound();
}

export async function listContent(kind: Kind) {
  await requireAdmin();
  const query = {
    select: { id: true, title: true, status: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
  } as const;
  if (kind === "articles") return prisma.article.findMany(query);
  if (kind === "updates") return prisma.update.findMany(query);
  return prisma.event.findMany(query);
}

export async function countContent(kind: Kind) {
  await requireAdmin();
  const count = (status: "DRAFT" | "PUBLISHED") => {
    if (kind === "articles") return prisma.article.count({ where: { status } });
    if (kind === "updates") return prisma.update.count({ where: { status } });
    return prisma.event.count({ where: { status } });
  };
  const [draft, published] = await Promise.all([count("DRAFT"), count("PUBLISHED")]);
  return { draft, published };
}

export async function getContent(kind: Kind, id: string) {
  await requireAdmin();
  const where = { where: { id } };
  if (kind === "articles")
    return { kind, item: (await prisma.article.findUnique(where)) ?? notFound() };
  if (kind === "updates")
    return { kind, item: (await prisma.update.findUnique(where)) ?? notFound() };
  return { kind, item: (await prisma.event.findUnique(where)) ?? notFound() };
}

export function toFormValues(
  kind: Kind,
  item: Record<string, unknown>,
): FormValues {
  return Object.fromEntries(
    FIELDS[kind].map(({ name, type }) => {
      const value = item[name];
      if (type === "checkbox") return [name, value === true];
      if (value instanceof Date) return [name, toInputValue(value)];
      return [name, typeof value === "string" ? value : ""];
    }),
  );
}
