import type { Metadata } from "next";
import { CategoryEditor } from "@/components/category-editor";
import { requireOwner } from "@/lib/admin";
import { CATEGORY_KINDS, type CategoryKind } from "@/lib/content";
import { listCategories } from "@/lib/queries";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireOwner();
  const kinds = Object.keys(CATEGORY_KINDS) as CategoryKind[];
  const lists = await Promise.all(kinds.map(listCategories));
  return (
    <>
      <h1 className="text-4xl font-extrabold tracking-tight">Categories</h1>
      <p className="mt-3 text-muted">Changes show on the site straight away.</p>
      <div className="mt-10 grid gap-14">
        {kinds.map((kind, i) => (
          <CategoryEditor key={kind} kind={kind} title={CATEGORY_KINDS[kind]} categories={lists[i]} />
        ))}
      </div>
    </>
  );
}
