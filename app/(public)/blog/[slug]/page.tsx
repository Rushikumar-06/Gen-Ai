import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleCards, ArticleView, writerHref } from "@/components/article";
import { Avatar } from "@/components/avatar";
import { Contents } from "@/components/contents";
import { Talk } from "@/components/discussion";
import { Share } from "@/components/share";
import { JsonLd, Page } from "@/components/ui";
import { listThreads } from "@/lib/discussions";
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
  const [settings, related, written, threads] = await Promise.all([
    getSettings(),
    relatedArticles(article),
    countByAuthor(article.author),
    listThreads({ about: "article", id: article.id, page: 1, take: 4 }),
  ]);
  const headings = outline(article.body);
  const url = absolute(`/blog/${article.slug}`);
  const writer = writerHref(article);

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
      <ArticleView
        article={article}
        aside={
          <aside className="grid gap-9 lg:sticky lg:top-8">
            <div className="flex items-center gap-4">
              <Avatar name={article.author} color={article.branch?.color} size={52} />
              <div className="min-w-0">
                <p className="heading text-lg break-words">{article.author}</p>
                <Link href={writer} className="link">
                  {writer.startsWith("/students") ? "See profile" : written === 1 ? "1 article" : `All ${written} articles`}
                </Link>
              </div>
            </div>
            {headings.length > 1 && <Contents headings={headings} />}
            <Share url={url} title={article.title} />
          </aside>
        }
      >
        <Talk
          about={`article:${article.id}`}
          threads={threads.items}
          total={threads.total}
          now={new Date()}
          className="max-w-[46rem] max-lg:order-last"
        />
      </ArticleView>
      {related.length > 0 && (
        <section className="section mt-16">
          <h2 className="title mb-8 text-[clamp(1.5rem,2.6vw,2.125rem)]">Read next</h2>
          <ArticleCards articles={related} heading="h3" />
        </section>
      )}
    </Page>
  );
}
