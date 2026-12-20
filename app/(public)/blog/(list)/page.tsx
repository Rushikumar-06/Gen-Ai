import Form from "next/form";
import Link from "next/link";
import { ArticleCards } from "@/components/article";
import { Avatar } from "@/components/avatar";
import { Empty, href, one, Page, PageIntro, pageNumber, Pagination, Tabs } from "@/components/ui";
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

  return (
    <Page>
      <div className="flex flex-wrap items-end justify-between gap-x-10">
        {author ? (
          <header className="mb-8 flex items-center gap-5">
            <Avatar name={author} size={72} />
            <div>
              <h1 className="title text-[clamp(2rem,4vw,3rem)] break-words">{author}</h1>
              <p className="mt-1 text-muted">
                {total} {total === 1 ? "article" : "articles"}.{" "}
                <Link href="/blog" className="link">
                  See everyone’s
                </Link>
              </p>
            </div>
          </header>
        ) : (
          <PageIntro title={text.title}>{text.description}</PageIntro>
        )}
        <Form action="/blog" role="search" className="mb-8 flex w-full gap-2 sm:w-auto">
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
            className="input sm:w-56"
          />
          <button className="button-quiet">Search</button>
        </Form>
      </div>
      <div className="mb-9">
        <Tabs
          label="Topics"
          items={[
            { href: href("/blog", { q: query, author }), label: "All", active: !category },
            ...categories.map(({ slug, name, color }) => ({
              href: href("/blog", { q: query, author, category: slug }),
              label: name,
              active: slug === category,
              color,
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
        <ArticleCards articles={items} />
      ) : (
        <Empty>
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
