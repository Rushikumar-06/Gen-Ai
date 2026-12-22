import Link from "next/link";
import { BranchMenu } from "@/components/branch";
import { Empty, Filters, href, one, Page, PageIntro, pageNumber, Pagination, Tabs } from "@/components/ui";
import { UpdateList } from "@/components/update";
import { getPageText, listBranches, listCategories, listUpdates, PAGE_SIZE } from "@/lib/queries";

export const generateMetadata = () => getPageText("updates");

export default async function UpdatesPage({ searchParams }: PageProps<"/updates">) {
  const params = await searchParams;
  const page = pageNumber(params.page);
  const now = new Date();
  const [categories, branches, text] = await Promise.all([
    listCategories("UPDATE"),
    listBranches(),
    getPageText("updates"),
  ]);
  const category = categories.find(({ slug }) => slug === one(params.category))?.slug;
  const branch = branches.find(({ slug }) => slug === one(params.branch));
  const { featured, items, total } = await listUpdates({ category, branch: branch?.slug, page });
  const kept = { category, branch: branch?.slug };

  return (
    <Page>
      <PageIntro
        title={text.title}
        tools={
          <Link href="/submit/opportunity" className="button">
            Share an opportunity
          </Link>
        }
      >
        {text.description}
      </PageIntro>
      <Filters>
        <Tabs
          label="Kinds of update"
          items={[
            { href: href("/updates", { branch: branch?.slug }), label: "All", active: !category },
            ...categories.map(({ slug, name }) => ({
              href: href("/updates", { branch: branch?.slug, category: slug }),
              label: name,
              active: slug === category,
            })),
          ]}
        />
        <BranchMenu branches={branches} path="/updates" params={{ category }} current={branch} />
      </Filters>
      <div className="grid gap-10">
        {featured.length > 0 && (
          <section>
            <h2 className="heading mb-1 text-2xl">Featured</h2>
            <UpdateList updates={featured} now={now} full />
          </section>
        )}
        {items.length > 0 && (
          <section>
            <h2 className={featured.length > 0 ? "heading mb-1 text-2xl" : "sr-only"}>Latest</h2>
            <UpdateList updates={items} now={now} full />
          </section>
        )}
        {!featured.length && !items.length && (
          <Empty icon="update">
            {category || branch || page > 1 ? (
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
      <Pagination path="/updates" params={kept} page={page} total={total} size={PAGE_SIZE} />
    </Page>
  );
}
