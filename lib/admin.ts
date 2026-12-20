import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";
import { CATEGORY_KIND_OF, FIELDS, KINDS, type Field, type Kind } from "./content";
import { prisma } from "./prisma";
import { listCategories } from "./queries";
import { toInputValue } from "./rules";

export type FormValues = Record<string, string | boolean>;

export const getAdmin = cache(async () => {
  const id = (await auth())?.user?.id;
  if (!id) return null;
  return prisma.admin.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, role: true },
  });
});

export async function requireAdmin() {
  return (await getAdmin()) ?? redirect("/admin/login");
}

export async function requireOwner() {
  const admin = await requireAdmin();
  return admin.role === "OWNER" ? admin : notFound();
}

export function parseKind(value: string): Kind {
  return KINDS.find((kind) => kind === value) ?? notFound();
}

type Row = { id: string; title?: string; name?: string; status: "DRAFT" | "PUBLISHED"; updatedAt: Date };
type Store = {
  findMany(args: object): Promise<Row[]>;
  findUnique(args: object): Promise<{ publishedAt: Date | null } | null>;
  count(args: object): Promise<number>;
  create(args: object): Promise<{ id: string; slug?: string }>;
  update(args: object): Promise<{ id: string; slug?: string }>;
  delete(args: object): Promise<Row>;
};

export const stores = {
  articles: prisma.article,
  updates: prisma.update,
  events: prisma.event,
  projects: prisma.project,
  members: prisma.member,
} as unknown as Record<Kind, Store>;

export async function listContent(kind: Kind) {
  await requireAdmin();
  const label = kind === "members" ? "name" : "title";
  const rows = await stores[kind].findMany({
    select: { id: true, [label]: true, status: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
  });
  return rows.map((row) => ({ ...row, title: row.title ?? row.name ?? "" }));
}

export async function countContent(kind: Kind) {
  await requireAdmin();
  const [draft, published] = await Promise.all([
    stores[kind].count({ where: { status: "DRAFT" } }),
    stores[kind].count({ where: { status: "PUBLISHED" } }),
  ]);
  return { draft, published };
}

export async function getContent(kind: Kind, id: string) {
  await requireAdmin();
  const where = { id };
  const include = { category: { select: { slug: true, name: true, color: true } } };
  if (kind === "articles")
    return { kind, item: (await prisma.article.findUnique({ where, include })) ?? notFound() };
  if (kind === "updates")
    return { kind, item: (await prisma.update.findUnique({ where, include })) ?? notFound() };
  if (kind === "events")
    return { kind, item: (await prisma.event.findUnique({ where, include })) ?? notFound() };
  if (kind === "projects")
    return { kind, item: (await prisma.project.findUnique({ where })) ?? notFound() };
  return { kind, item: (await prisma.member.findUnique({ where })) ?? notFound() };
}

export async function formFields(kind: Kind): Promise<Field[]> {
  await requireAdmin();
  const categoryKind = CATEGORY_KIND_OF[kind];
  if (!categoryKind) return FIELDS[kind];
  const categories = await listCategories(categoryKind);
  const options = Object.fromEntries(categories.map(({ id, name }) => [id, name]));
  return FIELDS[kind].map((field) =>
    field.type === "category" ? { ...field, type: "select", options } : field,
  );
}

export async function audit(admin: { id: string; name: string }, action: string, target: string) {
  await prisma.auditLog
    .create({ data: { adminId: admin.id, adminName: admin.name, action, target } })
    .catch((error) => console.error("Audit log write failed", error));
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
      if (typeof value === "number") return [name, String(value)];
      return [name, typeof value === "string" ? value : ""];
    }),
  );
}
