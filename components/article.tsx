import Image from "next/image";
import Link from "next/link";
import type { Article } from "@/generated/prisma/client";
import { ARTICLE_CATEGORIES } from "@/lib/content";
import { formatDate } from "@/lib/rules";
import { Markdown } from "./markdown";
import { Tag } from "./ui";

type Card = Pick<
  Article,
  "id" | "title" | "slug" | "description" | "coverUrl" | "author" | "category" | "publishedAt"
>;

const SHADES = ["bg-sky", "bg-peach", "bg-mint", "bg-yellow", "bg-lilac", "bg-pink"];

const categoryLabel = (id: string) =>
  ARTICLE_CATEGORIES[id as keyof typeof ARTICLE_CATEGORIES] ?? id;

function TokenCover({ title }: { title: string }) {
  const words = title.split(/\s+/).slice(0, 9);
  return (
    <div aria-hidden className="flex h-full flex-wrap content-center bg-surface p-5">
      {words.map((word, i) => (
        <span
          key={i}
          className={`h-7 ${SHADES[(i + title.length) % SHADES.length]}`}
          style={{ width: `${Math.min(word.length, 12) * 0.8 + 0.6}rem` }}
        />
      ))}
    </div>
  );
}

function Byline({ article }: { article: Pick<Article, "author" | "publishedAt"> }) {
  return (
    <p className="text-muted">
      By {article.author}
      {article.publishedAt && (
        <>
          {", "}
          <time dateTime={article.publishedAt.toISOString()}>{formatDate(article.publishedAt)}</time>
        </>
      )}
    </p>
  );
}

export function ArticleGrid({ articles, heading: Heading = "h2" }: { articles: Card[]; heading?: "h2" | "h3" }) {
  return (
    <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {articles.map((article) => (
        <li key={article.id} className="group relative flex flex-col gap-3">
          <div className="relative aspect-[8/5] overflow-hidden rounded-md">
            {article.coverUrl ? (
              <Image
                src={article.coverUrl}
                alt=""
                fill
                sizes="(min-width: 1024px) 22rem, (min-width: 640px) 45vw, 92vw"
                className="object-cover"
              />
            ) : (
              <TokenCover title={article.title} />
            )}
          </div>
          <div>
            <Tag id={article.category} label={categoryLabel(article.category)} />
          </div>
          <Heading className="text-xl leading-snug font-bold">
            <Link
              href={`/blog/${article.slug}`}
              className="decoration-2 underline-offset-4 group-hover:underline after:absolute after:inset-0"
            >
              {article.title}
            </Link>
          </Heading>
          <p className="line-clamp-3 text-muted">{article.description}</p>
          <Byline article={article} />
        </li>
      ))}
    </ul>
  );
}

export function ArticleView({ article }: { article: Article }) {
  return (
    <article className="mx-auto w-full max-w-[46rem] px-5 pt-10 sm:px-8 sm:pt-16">
      <Tag id={article.category} label={categoryLabel(article.category)} />
      <h1 className="mt-4 text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-5xl">
        {article.title}
      </h1>
      <p className="mt-5 text-xl text-muted">{article.description}</p>
      <div className="mt-5">
        <Byline article={article} />
      </div>
      {article.coverUrl && (
        <div className="relative mt-8 aspect-[8/5] overflow-hidden rounded-md">
          <Image
            src={article.coverUrl}
            alt=""
            fill
            preload
            sizes="(min-width: 768px) 42rem, 92vw"
            className="object-cover"
          />
        </div>
      )}
      <div className="mt-10">
        <Markdown>{article.body}</Markdown>
      </div>
    </article>
  );
}
