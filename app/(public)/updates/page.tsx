import Link from "next/link";
import { Empty, href, one, Page, PageIntro, pageNumber, Pagination, Tabs } from "@/components/ui";
import { UpdateItem } from "@/components/update";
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
      <div className="mb-9">
        <Tabs
          label="Kinds of update"
          items={[
            { href: "/updates", label: "All", active: !category },
            ...categories.map(({ slug, name, color }) => ({
              href: href("/updates", { category: slug }),
              label: name,
              active: slug === category,
              color,
            })),
          ]}
        />
      </div>
      <div className="max-w-5xl">
        {featured.length > 0 && (
          <section className="mb-12">
            <h2 className="sr-only">Featured</h2>
            <ul className="grid gap-4">
              {featured.map((update) => (
                <UpdateItem key={update.id} update={update} now={now} featured />
              ))}
            </ul>
          </section>
        )}
        {items.length > 0 && (
          <section>
            <h2 className="sr-only">Latest</h2>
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
    </Page>
  );
}
