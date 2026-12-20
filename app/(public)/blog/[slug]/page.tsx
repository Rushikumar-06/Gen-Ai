import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleCards, authorHref, ArticleView } from "@/components/article";
import { Avatar } from "@/components/avatar";
import { Share } from "@/components/share";
import { JsonLd, Page } from "@/components/ui";
import { outline } from "@/lib/markdown";
import { countByAuthor, getArticle, getSettings, relatedArticles } from "@/lib/queries";
import { absolute } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const article = await getArticle((await params).slug);
  if (!article) return { title: "Page not found" };
  const { title, description, author, coverUrl, publishedAt, slug } = article;
  return {
    title,
    description,
    authors: [{ name: author }],
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      type: "article",
      title,
      description,
      publishedTime: publishedAt?.toISOString(),
      images: [coverUrl ?? `/og/blog/${slug}`],
    },
  };
}

export default async function ArticlePage({ params }: PageProps<"/blog/[slug]">) {
  const article = await getArticle((await params).slug);
  if (!article) notFound();
  const [settings, related, written] = await Promise.all([
    getSettings(),
    relatedArticles(article),
    countByAuthor(article.author),
  ]);
  const headings = outline(article.body);
  const url = absolute(`/blog/${article.slug}`);

  return (
    <Page key={article.id}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: article.title,
          description: article.description,
          image: article.coverUrl ?? absolute(`/og/blog/${article.slug}`),
          datePublished: article.publishedAt,
          dateModified: article.updatedAt,
          author: { "@type": "Person", name: article.author },
          publisher: { "@type": "Organization", name: settings.name },
          mainEntityOfPage: url,
        }}
      />
      <div aria-hidden className="progress" />
      <div className="columns">
        <div className="column">
          <ArticleView article={article} />
        </div>
        <aside className="grid gap-9 lg:sticky lg:top-9">
          <div className="flex items-center gap-4">
            <Avatar name={article.author} size={52} />
            <div className="min-w-0">
              <p className="heading text-lg break-words">{article.author}</p>
              <Link href={authorHref(article.author)} className="link">
                {written === 1 ? "1 article" : `All ${written} articles`}
              </Link>
            </div>
          </div>
          {headings.length > 1 && (
            <nav aria-label="On this page" className="max-lg:hidden">
              <h2 className="mb-2 font-semibold">On this page</h2>
              <ul className="border-l-2">
                {headings.map(({ id, text }, i) => (
                  <li key={id + i}>
                    <a
                      href={`#${id}`}
                      className="-ml-0.5 block border-l-2 border-transparent py-1.5 pl-4 text-muted transition-colors hover:border-accent hover:text-ink"
                    >
                      {text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <Share url={url} title={article.title} />
        </aside>
      </div>
      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="title mb-7 text-3xl">Read next</h2>
          <ArticleCards articles={related} heading="h3" />
        </section>
      )}
    </Page>
  );
}
