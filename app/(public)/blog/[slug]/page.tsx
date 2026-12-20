import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleGrid, ArticleView } from "@/components/article";
import { getArticle, relatedArticles } from "@/lib/queries";

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const article = await getArticle((await params).slug);
  if (!article) return { title: "Page not found" };
  const { title, description, author, coverUrl, publishedAt } = article;
  return {
    title,
    description,
    authors: [{ name: author }],
    openGraph: {
      type: "article",
      title,
      description,
      publishedTime: publishedAt?.toISOString(),
      images: coverUrl ? [coverUrl] : undefined,
    },
  };
}

export default async function ArticlePage({ params }: PageProps<"/blog/[slug]">) {
  const article = await getArticle((await params).slug);
  if (!article) notFound();
  const related = await relatedArticles(article);

  return (
    <>
      <ArticleView article={article} />
      {related.length > 0 && (
        <section className="shell mt-20">
          <h2 className="mb-8 text-3xl font-extrabold tracking-tight">Related articles</h2>
          <ArticleGrid articles={related} heading="h3" />
        </section>
      )}
    </>
  );
}
