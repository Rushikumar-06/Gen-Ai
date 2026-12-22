import type { Metadata } from "next";
import { AdminTitle } from "@/components/admin-ui";
import { CategoryEditor } from "@/components/category-editor";
import { requireSuper } from "@/lib/admin";
import { CATEGORY_KINDS, type CategoryKind } from "@/lib/content";
import { listCategories } from "@/lib/queries";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireSuper();
  const kinds = Object.keys(CATEGORY_KINDS) as CategoryKind[];
  const lists = await Promise.all(kinds.map(listCategories));
  return (
    <>
      <AdminTitle title="Categories" note="Changes show on the site straight away." />
      <div className="grid items-start gap-12 2xl:grid-cols-3 2xl:gap-8">
        {kinds.map((kind, i) => (
          <CategoryEditor key={kind} kind={kind} title={CATEGORY_KINDS[kind]} categories={lists[i]} />
        ))}
      </div>
    </>
  );
}
