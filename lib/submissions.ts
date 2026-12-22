import "server-only";
import { kindsOf } from "./access";
import { withinReach } from "./admin";
import { ANNOUNCEMENT, REVIEW_STATUSES, SUBMIT_FIELDS, SUBMIT_KINDS, type Field, type SubmitKind } from "./content";
import type { Person } from "./person";
import { prisma } from "./prisma";
import { BRANCH, listCategories } from "./queries";
import { toInputValue } from "./rules";

export type ReviewStatus = keyof typeof REVIEW_STATUSES;
export const IN_REVIEW = Object.keys(REVIEW_STATUSES) as ReviewStatus[];
export const isInReview = (status: string): status is ReviewStatus => status in REVIEW_STATUSES;

export const kindOf = (value: string) => (Object.hasOwn(SUBMIT_KINDS, value) ? (value as SubmitKind) : null);

const ROW = {
  id: true,
  title: true,
  status: true,
  submittedAt: true,
  updatedAt: true,
  reviewNote: true,
  submittedBy: { select: { name: true } },
  ...BRANCH,
} as const;
const LABELLED = { ...ROW, category: { select: { name: true, slug: true } } } as const;

export const canReview = (admin: Person, kind: SubmitKind) => kindsOf(admin).includes(SUBMIT_KINDS[kind].kind);

export async function countWaiting(admin: Person) {
  const where = { status: "SUBMITTED" as const, ...withinReach(admin) };
  const [articles, updates, projects] = await Promise.all([
    prisma.article.count({ where }),
    prisma.update.count({ where }),
    canReview(admin, "project") ? prisma.project.count({ where }) : 0,
  ]);
  return articles + updates + projects;
}

export async function listSubmissions(admin: Person, status: ReviewStatus) {
  const query = {
    where: { status, ...withinReach(admin) },
    orderBy: { submittedAt: status === "SUBMITTED" ? ("asc" as const) : ("desc" as const) },
    take: 100,
  };
  const [articles, updates, projects] = await Promise.all([
    prisma.article.findMany({ ...query, select: LABELLED }),
    prisma.update.findMany({ ...query, select: LABELLED }),
    canReview(admin, "project") ? prisma.project.findMany({ ...query, select: ROW }) : [],
  ]);
  const time = ({ submittedAt }: { submittedAt: Date | null }) => submittedAt?.getTime() ?? 0;
  const order = status === "SUBMITTED" ? 1 : -1;
  return [
    ...articles.map((item) => ({ ...item, kind: "article" as const })),
    ...updates.map((item) => ({ ...item, kind: "opportunity" as const })),
    ...projects.map((item) => ({ ...item, category: null, kind: "project" as const })),
  ].sort((a, b) => (time(a) - time(b)) * order);
}

export async function mySubmissions(personId: string) {
  const query = { where: { submittedById: personId }, orderBy: { createdAt: "desc" as const }, take: 100 };
  const [articles, updates, projects] = await Promise.all([
    prisma.article.findMany({ ...query, select: { ...ROW, slug: true } }),
    prisma.update.findMany({ ...query, select: ROW }),
    prisma.project.findMany({ ...query, select: { ...ROW, slug: true } }),
  ]);
  const time = ({ submittedAt }: { submittedAt: Date | null }) => submittedAt?.getTime() ?? 0;
  return [
    ...articles.map(({ slug, ...item }) => ({ ...item, kind: "article" as const, href: `/blog/${slug}` })),
    ...updates.map((item) => ({ ...item, kind: "opportunity" as const, href: `/updates/${item.id}` })),
    ...projects.map(({ slug, ...item }) => ({ ...item, kind: "project" as const, href: `/projects/${slug}` })),
  ].sort((a, b) => time(b) - time(a));
}

export const changesWanted = async (personId: string) =>
  (await mySubmissions(personId)).filter(({ status }) => status === "CHANGES");

export function mySubmission(kind: SubmitKind, id: string, personId: string) {
  const where = { id, submittedById: personId };
  if (kind === "article") return prisma.article.findFirst({ where, include: BRANCH });
  if (kind === "project") return prisma.project.findFirst({ where, include: BRANCH });
  return prisma.update.findFirst({ where, include: BRANCH });
}

export async function submitFields(kind: SubmitKind): Promise<Field[]> {
  if (kind === "project") return SUBMIT_FIELDS.project;
  const categories = await listCategories(kind === "article" ? "ARTICLE" : "UPDATE");
  const options = Object.fromEntries(
    categories.filter(({ slug }) => slug !== ANNOUNCEMENT).map(({ id, name }) => [id, name]),
  );
  return SUBMIT_FIELDS[kind].map((field) => (field.type === "category" ? { ...field, type: "select", options } : field));
}

export const submitValues = (kind: SubmitKind, item: Record<string, unknown>) =>
  Object.fromEntries(
    SUBMIT_FIELDS[kind].map(({ name }) => {
      const value = item[name];
      return [name, value instanceof Date ? toInputValue(value) : String(value ?? "")];
    }),
  );
