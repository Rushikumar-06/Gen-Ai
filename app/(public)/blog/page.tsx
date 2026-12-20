import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { ArticleGrid } from "@/components/article";
import { Empty, href, one, PageIntro, pageNumber, Pagination, Tabs } from "@/components/ui";
import { ARTICLE_CATEGORIES, TINTS } from "@/lib/content";
import { listArticles, PAGE_SIZE } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Articles",
  description: "Tutorials, technical write-ups and research notes from GenAI Club members.",
};

export default async function BlogPage({ searchParams }: PageProps<"/blog">) {
  const params = await searchParams;
  const query = one(params.q).trim().slice(0, 100);
  const category = Object.keys(ARTICLE_CATEGORIES).find((id) => id === one(params.category));
  const page = pageNumber(params.page);
  const { items, total } = await listArticles({ query, category, page });

  return (
    <div className="shell">
      <PageIntro title="Articles">
        Tutorials, technical write-ups and research notes from club members.
      </PageIntro>
      <div className="mb-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <Tabs
          label="Article categories"
          items={[
            { href: href("/blog", { q: query }), label: "All", active: !category },
            ...Object.entries(ARTICLE_CATEGORIES).map(([id, label]) => ({
              href: href("/blog", { q: query, category: id }),
              label,
              active: id === category,
              tint: TINTS[id],
            })),
          ]}
        />
        <Form action="/blog" role="search" className="flex w-full gap-2 sm:w-auto">
          {category && <input type="hidden" name="category" value={category} />}
          <label htmlFor="q" className="sr-only">
            Search articles
          </label>
          <input
            key={query}
            id="q"
            name="q"
            type="search"
            defaultValue={query}
            placeholder="Search articles"
            className="input sm:w-64"
          />
          <button className="button">Search</button>
        </Form>
      </div>
      {query && items.length > 0 && (
        <p className="mb-6 text-muted">
          {total} {total === 1 ? "article matches" : "articles match"} “{query}”.
        </p>
      )}
      {items.length > 0 ? (
        <ArticleGrid articles={items} />
      ) : (
        <Empty>
          {query || category || page > 1 ? (
            <>
              No articles match.{" "}
              <Link className="link" href="/blog">
                Show all articles
              </Link>
            </>
          ) : (
            "The first article is on its way."
          )}
        </Empty>
      )}
      <Pagination path="/blog" params={{ q: query, category }} page={page} total={total} size={PAGE_SIZE} />
    </div>
  );
}
