import "server-only";
import { notFound, redirect } from "next/navigation";
import { homeBranch, isStaff, isSuper, kindsOf, canReach } from "./access";
import { CATEGORY_KIND_OF, FIELDS, KINDS, type Field, type Kind } from "./content";
import { getPerson, signInHref, type Person } from "./person";
import { prisma } from "./prisma";
import { BRANCH, listBranches, listCategories, type BranchTag } from "./queries";
import { toInputValue } from "./rules";

export type FormValues = Record<string, string | boolean>;

export async function getAdmin() {
  const person = await getPerson();
  return person && isStaff(person) ? person : null;
}

export async function requireAdmin() {
  const person = (await getPerson()) ?? redirect(signInHref("/admin"));
  return isStaff(person) ? person : notFound();
}

export async function requireSuper() {
  const admin = await requireAdmin();
  return isSuper(admin) ? admin : notFound();
}

export async function requireKind(kind: Kind) {
  const admin = await requireAdmin();
  return kindsOf(admin).includes(kind) ? admin : notFound();
}

export const withinReach = (admin: Person) => (isSuper(admin) ? {} : { branchId: homeBranch(admin) });

export const EDITABLE = { status: { in: ["DRAFT", "PUBLISHED"] as ("DRAFT" | "PUBLISHED")[] } };

export function parseKind(value: string): Kind {
  return KINDS.find((kind) => kind === value) ?? notFound();
}

type Row = {
  id: string;
  title?: string;
  name?: string;
  status: "DRAFT" | "PUBLISHED";
  updatedAt: Date;
  startAt?: Date;
  branch: BranchTag | null;
  _count?: { registrations: number };
};
type Store = {
  findMany(args: object): Promise<Row[]>;
  findUnique(args: object): Promise<{ publishedAt: Date | null; branchId: string | null } | null>;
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

export const ADMIN_PAGE_SIZE = 25;

export const adminPage = (page: number) => ({ skip: (page - 1) * ADMIN_PAGE_SIZE, take: ADMIN_PAGE_SIZE });

export async function listContent(
  kind: Kind,
  { query, status, branchId, page }: { query: string; status?: "DRAFT" | "PUBLISHED"; branchId?: string; page: number },
) {
  const admin = await requireKind(kind);
  const label = kind === "members" ? "name" : "title";
  const where = {
    ...(status ? { status } : EDITABLE),
    ...(branchId && { branchId }),
    ...withinReach(admin),
    ...(query && { [label]: { contains: query, mode: "insensitive" } }),
  };
  const [rows, total] = await Promise.all([
    stores[kind].findMany({
      where,
      select: {
        id: true,
        [label]: true,
        status: true,
        updatedAt: true,
        ...BRANCH,
        ...(kind === "events" && {
          startAt: true,
          _count: { select: { registrations: { where: { status: { not: "CANCELLED" } } } } },
        }),
      },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      ...adminPage(page),
    }),
    stores[kind].count({ where }),
  ]);
  return { total, items: rows.map((row) => ({ ...row, title: row.title ?? row.name ?? "" })) };
}

export async function countContent(kind: Kind) {
  const reach = withinReach(await requireKind(kind));
  const [draft, published] = await Promise.all([
    stores[kind].count({ where: { status: "DRAFT", ...reach } }),
    stores[kind].count({ where: { status: "PUBLISHED", ...reach } }),
  ]);
  return { draft, published };
}

export async function getContent(kind: Kind, id: string) {
  const admin = await requireKind(kind);
  const mine = <T extends { branchId: string | null }>(item: T | null) =>
    item && canReach(admin, item.branchId) ? item : notFound();
  const where = { id };
  const include = { category: { select: { slug: true, name: true, color: true } }, ...BRANCH };
  if (kind === "articles") return { kind, item: mine(await prisma.article.findUnique({ where, include })) };
  if (kind === "updates") return { kind, item: mine(await prisma.update.findUnique({ where, include })) };
  if (kind === "events") return { kind, item: mine(await prisma.event.findUnique({ where, include })) };
  if (kind === "projects") return { kind, item: mine(await prisma.project.findUnique({ where, include: BRANCH })) };
  return { kind, item: mine(await prisma.member.findUnique({ where, include: BRANCH })) };
}

export async function formFields(kind: Kind): Promise<Field[]> {
  const admin = await requireKind(kind);
  const categoryKind = CATEGORY_KIND_OF[kind];
  const [categories, branches] = await Promise.all([
    categoryKind ? listCategories(categoryKind) : [],
    isSuper(admin) ? listBranches() : [],
  ]);
  const options: Partial<Record<Field["type"], Record<string, string>>> = {
    category: Object.fromEntries(categories.map(({ id, name }) => [id, name])),
    branch: Object.fromEntries(branches.map(({ id, name, college }) => [id, `${name}, ${college}`])),
  };
  return FIELDS[kind]
    .filter(({ type }) => type !== "branch" || branches.length > 0)
    .map((field) => (options[field.type] ? { ...field, type: "select", options: options[field.type] } : field));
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
