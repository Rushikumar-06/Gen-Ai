import Link from "next/link";
import { Empty, href, one, Page, PageIntro, pageNumber, Pagination, Tabs } from "@/components/ui";
import { UpdateList } from "@/components/update";
import { getPageText, listCategories, listUpdates, PAGE_SIZE } from "@/lib/queries";

export const generateMetadata = () => getPageText("updates");

export default async function UpdatesPage({ searchParams }: PageProps<"/updates">) {
  const params = await searchParams;
  const categories = await listCategories("UPDATE");
  const category = categories.find(({ slug }) => slug === one(params.category))?.slug;
  const page = pageNumber(params.page);
  const now = new Date();
  const [text, { featured, items, total }] = await Promise.all([
    getPageText("updates"),
    listUpdates({ category, page }),
  ]);

  return (
    <Page>
      <PageIntro title={text.title}>{text.description}</PageIntro>
      <div className="mb-8">
        <Tabs
          label="Kinds of update"
          items={[
            { href: "/updates", label: "All", active: !category },
            ...categories.map(({ slug, name }) => ({
              href: href("/updates", { category: slug }),
              label: name,
              active: slug === category,
            })),
          ]}
        />
      </div>
      <div className="grid gap-12">
        {featured.length > 0 && (
          <section>
            <h2 className="title mb-5 text-3xl">Featured</h2>
            <UpdateList updates={featured} now={now} full />
          </section>
        )}
        {items.length > 0 && (
          <section>
            <h2 className={featured.length > 0 ? "title mb-5 text-3xl" : "sr-only"}>Latest</h2>
            <UpdateList updates={items} now={now} full />
          </section>
        )}
        {!featured.length && !items.length && (
          <Empty icon="update">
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
      </div>
      <Pagination path="/updates" params={{ category }} page={page} total={total} size={PAGE_SIZE} />
    </Page>
  );
}
