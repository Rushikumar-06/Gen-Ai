import Form from "next/form";
import Link from "next/link";
import { ArticleCards } from "@/components/article";
import { Avatar } from "@/components/avatar";
import { Empty, href, one, Page, PageIntro, pageNumber, Pagination, Path, Tabs } from "@/components/ui";
import { getPageText, listArticles, listCategories, PAGE_SIZE } from "@/lib/queries";

export const generateMetadata = () => getPageText("articles");

export default async function BlogPage({ searchParams }: PageProps<"/blog">) {
  const params = await searchParams;
  const query = one(params.q).trim().slice(0, 100);
  const author = one(params.author).trim().slice(0, 100);
  const categories = await listCategories("ARTICLE");
  const category = categories.find(({ slug }) => slug === one(params.category))?.slug;
  const page = pageNumber(params.page);
  const [text, { items, total }] = await Promise.all([
    getPageText("articles"),
    listArticles({ query, category, author, page }),
  ]);

  const search = (
    <Form action="/blog" role="search" className="flex w-full gap-2 sm:w-auto">
      {category && <input type="hidden" name="category" value={category} />}
      {author && <input type="hidden" name="author" value={author} />}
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
        className="input sm:w-60"
      />
      <button className="button-quiet">Search</button>
    </Form>
  );

  return (
    <Page key={author}>
      {author ? (
        <header className="head">
          <span aria-hidden className="mesh" />
          <Path href="/blog" label="Articles" />
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
            <div className="flex min-w-0 items-center gap-5">
              <Avatar name={author} size={76} />
              <div className="min-w-0">
                <h1 data-enter="lines" className="title text-[clamp(2rem,4vw,3.25rem)] break-words">
                  {author}
                </h1>
                <p className="mt-1.5 text-muted">
                  {total} {total === 1 ? "article" : "articles"}
                </p>
              </div>
            </div>
            {search}
          </div>
        </header>
      ) : (
        <PageIntro title={text.title} tools={search}>
          {text.description}
        </PageIntro>
      )}
      <div className="mb-10">
        <Tabs
          label="Topics"
          items={[
            { href: href("/blog", { q: query, author }), label: "All", active: !category },
            ...categories.map(({ slug, name }) => ({
              href: href("/blog", { q: query, author, category: slug }),
              label: name,
              active: slug === category,
            })),
          ]}
        />
      </div>
      {query && items.length > 0 && (
        <p className="mb-6 text-muted">
          {total} {total === 1 ? "article matches" : "articles match"} “{query}”.
        </p>
      )}
      {items.length > 0 ? (
        <ArticleCards articles={items} lead={page === 1 && !query && !author && !category} />
      ) : (
        <Empty icon="article">
          {query || category || author || page > 1 ? (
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
      <Pagination path="/blog" params={{ q: query, author, category }} page={page} total={total} size={PAGE_SIZE} />
    </Page>
  );
}
