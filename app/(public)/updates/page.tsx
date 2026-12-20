import type { Metadata } from "next";
import Link from "next/link";
import { Empty, href, one, PageIntro, pageNumber, Pagination, Tabs } from "@/components/ui";
import { UpdateItem } from "@/components/update";
import { colorClass } from "@/lib/content";
import { listCategories, listUpdates, PAGE_SIZE } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Updates",
  description: "Hackathons, competitions, GenAI news and opportunities, with their deadlines.",
};

export default async function UpdatesPage({ searchParams }: PageProps<"/updates">) {
  const params = await searchParams;
  const categories = await listCategories("UPDATE");
  const category = categories.find(({ slug }) => slug === one(params.category))?.slug;
  const page = pageNumber(params.page);
  const now = new Date();
  const { featured, items, total } = await listUpdates({ category, page });

  return (
    <div className="shell">
      <PageIntro title="Updates">
        Hackathons, competitions, GenAI news and opportunities worth your time.
      </PageIntro>
      <div className="mb-10">
        <Tabs
          label="Update categories"
          items={[
            { href: "/updates", label: "All", active: !category },
            ...categories.map(({ slug, name, color }) => ({
              href: href("/updates", { category: slug }),
              label: name,
              active: slug === category,
              tint: colorClass(color),
            })),
          ]}
        />
      </div>
      {featured.length > 0 && (
        <section className="mb-14">
          <h2 className="mb-5 text-2xl font-extrabold tracking-tight">Featured</h2>
          <ul className="grid gap-5 md:grid-cols-[repeat(auto-fit,minmax(20rem,1fr))]">
            {featured.map((update) => (
              <UpdateItem key={update.id} update={update} now={now} featured />
            ))}
          </ul>
        </section>
      )}
      {items.length > 0 && (
        <section>
          <h2 className="mb-5 text-2xl font-extrabold tracking-tight">Latest</h2>
          <ul>
            {items.map((update) => (
              <UpdateItem key={update.id} update={update} now={now} />
            ))}
          </ul>
        </section>
      )}
      {!featured.length && !items.length && (
        <Empty>
          {category || page > 1 ? (
            <>
              Nothing here right now.{" "}
              <Link className="link" href="/updates">
                Show all updates
              </Link>
            </>
          ) : (
            "No updates yet. New hackathons and deadlines will show up here."
          )}
        </Empty>
      )}
      <Pagination path="/updates" params={{ category }} page={page} total={total} size={PAGE_SIZE} />
    </div>
  );
}
