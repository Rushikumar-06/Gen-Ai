import Link from "next/link";
import type { Article } from "@/generated/prisma/client";
import type { ArticleCard, WithCategory } from "@/lib/queries";
import { formatDate, readingMinutes } from "@/lib/rules";
import { Avatar } from "./avatar";
import { Cover } from "./cover";
import { Markdown } from "./markdown";
import { href, Tag } from "./ui";

export const authorHref = (author: string) => href("/blog", { author });

export function Byline({
  article,
  children,
}: {
  article: Pick<Article, "author" | "publishedAt">;
  children?: React.ReactNode;
}) {
  return (
    <div className="relative z-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.9375rem]">
      <Link href={authorHref(article.author)} className="group/by flex items-center gap-2.5 font-semibold">
        <Avatar name={article.author} size={28} />
        <span className="underline-offset-4 group-hover/by:underline">{article.author}</span>
      </Link>
      {article.publishedAt && (
        <time dateTime={article.publishedAt.toISOString()} className="text-muted">
          {formatDate(article.publishedAt)}
        </time>
      )}
      {children}
    </div>
  );
}

export function ArticleCards({
  articles,
  heading: Heading = "h2",
  row = false,
}: {
  articles: ArticleCard[];
  heading?: "h2" | "h3";
  row?: boolean;
}) {
  return (
    <div className="cards-box">
      <ul className={`cards rise ${row ? "cards-row" : ""}`}>
        {articles.map((article, i) => (
          <li key={article.id} className="card group">
            <Cover
              src={article.coverUrl}
              color={article.category.color}
              icon="article"
              label={article.category.name}
              morph={article.id}
              eager={!row && i < 2}
              sizes="(min-width: 1800px) 24rem, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw"
            />
            <div className="flex flex-1 flex-col gap-2 p-5">
              <Heading className="heading text-xl break-words">
                <Link href={`/blog/${article.slug}`} className="after:absolute after:inset-0">
                  <span className="draw">{article.title}</span>
                </Link>
              </Heading>
              <p className="line-clamp-2 text-muted">{article.description}</p>
              <div className="mt-auto pt-3">
                <Byline article={article} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ArticleView({ article }: { article: WithCategory<Article> }) {
  return (
    <article>
      <header className="max-w-[46rem]">
        <Tag category={article.category} />
        <h1 className="title mt-3 text-[clamp(2.25rem,5vw,3.5rem)] break-words">{article.title}</h1>
        <p className="mt-4 text-xl text-muted">{article.description}</p>
        <div className="mt-6">
          <Byline article={article}>
            <span className="text-muted">{readingMinutes(article.body)} min read</span>
          </Byline>
        </div>
      </header>
      <Cover
        src={article.coverUrl}
        color={article.category.color}
        icon="article"
        morph={article.id}
        eager
        sizes="(min-width: 1024px) 48rem, 92vw"
        className={`mt-8 rounded-2xl ${article.coverUrl ? "md:aspect-2/1" : "aspect-3/1"}`}
      />
      <div className="mt-10 max-w-[44rem]">
        <Markdown>{article.body}</Markdown>
      </div>
    </article>
  );
}
