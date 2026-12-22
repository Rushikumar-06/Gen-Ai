import Link from "next/link";
import { ArticleCards } from "@/components/article";
import { Avatar } from "@/components/avatar";
import { BranchMenu } from "@/components/branch";
import {
  Empty,
  Filters,
  href,
  one,
  Page,
  PageIntro,
  pageNumber,
  Pagination,
  Path,
  SearchField,
  Tabs,
} from "@/components/ui";
import { getPageText, listArticles, listBranches, listCategories, PAGE_SIZE } from "@/lib/queries";

export const generateMetadata = () => getPageText("articles");

export default async function BlogPage({ searchParams }: PageProps<"/blog">) {
  const params = await searchParams;
  const query = one(params.q).trim().slice(0, 100);
  const author = one(params.author).trim().slice(0, 100);
  const page = pageNumber(params.page);
  const [categories, branches, text] = await Promise.all([
    listCategories("ARTICLE"),
    listBranches(),
    getPageText("articles"),
  ]);
  const category = categories.find(({ slug }) => slug === one(params.category))?.slug;
  const branch = branches.find(({ slug }) => slug === one(params.branch));
  const { items, total } = await listArticles({ query, category, author, branch: branch?.slug, page });
  const kept = { q: query, author, category, branch: branch?.slug };

  return (
    <Page key={author}>
      {author ? (
        <header className="head">
          <span aria-hidden className="mesh" />
          <Path href="/blog" label="Articles" />
          <div className="flex min-w-0 items-center gap-5">
            <Avatar name={author} color={items[0]?.branch?.color} size={72} />
            <div className="min-w-0">
              <h1 className="title text-[clamp(1.75rem,3vw,2.5rem)] break-words">{author}</h1>
              <p className="mt-1 text-muted">
                {total} {total === 1 ? "article" : "articles"}
              </p>
            </div>
          </div>
        </header>
      ) : (
        <PageIntro
          title={text.title}
          tools={
            <Link href="/submit/article" className="button">
              Write an article
            </Link>
          }
        >
          {text.description}
        </PageIntro>
      )}
      <Filters>
        <Tabs
          label="Topics"
          items={[
            { href: href("/blog", { ...kept, category: undefined }), label: "All", active: !category },
            ...categories.map(({ slug, name }) => ({
              href: href("/blog", { ...kept, category: slug }),
              label: name,
              active: slug === category,
            })),
          ]}
        />
        <div className="flex flex-wrap gap-2 max-sm:w-full">
          <BranchMenu branches={branches} path="/blog" params={{ ...kept, branch: undefined }} current={branch} />
          <SearchField path="/blog" label="Search articles" query={query} hidden={{ ...kept, q: undefined }} />
        </div>
      </Filters>
      {query && items.length > 0 && (
        <p className="mb-6 text-muted">
          {total} {total === 1 ? "article matches" : "articles match"} “{query}”.
        </p>
      )}
      {items.length > 0 ? (
        <ArticleCards articles={items} lead={page === 1 && !query && !author && !category && !branch} />
      ) : (
        <Empty icon="article">
          {query || category || author || branch || page > 1 ? (
            <>
              No articles match.{" "}
              <Link className="link" href="/blog">
                Show all articles
              </Link>
            </>
          ) : (
            <>
              No articles yet.{" "}
              <Link className="link" href="/submit/article">
                Write the first one
              </Link>
            </>
          )}
        </Empty>
      )}
      <Pagination path="/blog" params={kept} page={page} total={total} size={PAGE_SIZE} />
    </Page>
  );
}
