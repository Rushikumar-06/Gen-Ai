import type { Metadata } from "next";
import { AdminTitle } from "@/components/admin-ui";
import { AddCategory, CategoryList } from "@/components/category-editor";
import { href, one, Tabs } from "@/components/ui";
import { requireSuper } from "@/lib/admin";
import { CATEGORY_KINDS, isFixed, type CategoryKind } from "@/lib/content";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage({ searchParams }: PageProps<"/admin/categories">) {
  await requireSuper();
  const kinds = Object.keys(CATEGORY_KINDS) as CategoryKind[];
  const wanted = one((await searchParams).kind).toUpperCase();
  const kind = kinds.find((value) => value === wanted) ?? kinds[0];
  const categories = await prisma.category.findMany({
    where: { kind },
    orderBy: [{ position: "asc" }, { name: "asc" }],
    include: { _count: { select: { articles: true, updates: true, events: true } } },
  });
  return (
    <>
      <AdminTitle title="Categories" note="Visitors filter by these. Changes show on the site straight away." />
      <div className="mb-6">
        <Tabs
          label="Kinds"
          items={kinds.map((value) => ({
            href: href("/admin/categories", { kind: value === kinds[0] ? undefined : value.toLowerCase() }),
            label: CATEGORY_KINDS[value].many,
            active: value === kind,
          }))}
        />
      </div>
      <div className="columns">
        <CategoryList
          key={kind}
          kind={kind}
          categories={categories.map(({ id, name, slug, _count }) => ({
            id,
            name,
            fixed: isFixed({ kind, slug }),
            used: _count.articles + _count.updates + _count.events,
          }))}
        />
        <AddCategory key={`add-${kind}`} kind={kind} />
      </div>
    </>
  );
}
