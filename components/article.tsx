import Link from "next/link";
import { ViewTransition } from "react";
import type { Article } from "@/generated/prisma/client";
import type { ArticleCard, BranchTag, WithCategory, WithPhoto, Writer } from "@/lib/queries";
import { formatDate, readingMinutes } from "@/lib/rules";
import { Avatar } from "./avatar";
import { BranchName } from "./branch";
import { Cover } from "./cover";
import { Markdown } from "./markdown";
import { FORWARD, href, Path, Tag } from "./ui";

export const authorHref = (author: string) => href("/blog", { author });

export function writerHref({ author, submittedBy }: { author: string } & Writer) {
  const profile = submittedBy?.suspendedAt ? null : submittedBy?.profile;
  return profile?.isPublic ? `/students/${profile.handle}` : authorHref(author);
}

export function Byline({
  article,
  children,
}: {
  article: Pick<Article, "author" | "publishedAt"> & { branch: BranchTag | null } & Writer;
  children?: React.ReactNode;
}) {
  return (
    <div className="relative z-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.9375rem]">
      <Link href={writerHref(article)} className="group/by flex items-center gap-2.5 font-semibold">
        <Avatar name={article.author} color={article.branch?.color} size={28} />
        <span className="underline-offset-4 group-hover/by:underline">{article.author}</span>
      </Link>
      {article.branch && (
        <span className="text-muted">
          <BranchName branch={article.branch} link />
        </span>
      )}
      {article.publishedAt && (
        <time dateTime={article.publishedAt.toISOString()} className="text-muted">
          {formatDate(article.publishedAt)}
        </time>
      )}
      {children}
    </div>
  );
}

const CoveringLink = ({ article }: { article: ArticleCard }) => (
  <Link href={`/blog/${article.slug}`} transitionTypes={FORWARD} className="after:absolute after:inset-0">
    <span className="hop">{article.title}</span>
  </Link>
);

export function ArticleCards({
  articles,
  heading: Heading = "h2",
  lead = false,
}: {
  articles: ArticleCard[];
  heading?: "h2" | "h3";
  lead?: boolean;
}) {
  return (
    <div className="cards-box">
      <ul className={`cards rise ${lead ? "cards-lead" : ""}`}>
        {articles.map((article, i) => (
          <ViewTransition key={article.id} update="row" default="none">
            <li className="card group">
              <Cover
                src={article.photo}
                morph={article.id}
                eager={i < 2}
                sizes={
                  lead && i === 0
                    ? "(min-width: 1200px) 50vw, 92vw"
                    : "(min-width: 1800px) 26rem, (min-width: 1200px) 30vw, (min-width: 700px) 45vw, 92vw"
                }
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5 pt-5">
                <Tag category={article.category} />
                <Heading className="heading card-title break-words">
                  <CoveringLink article={article} />
                </Heading>
                <p className="line-clamp-2 text-muted">{article.description}</p>
                <div className="mt-auto pt-2.5">
                  <Byline article={article} />
                </div>
              </div>
            </li>
          </ViewTransition>
        ))}
      </ul>
    </div>
  );
}

export function ArticleFeature({ articles: [lead, ...rest] }: { articles: ArticleCard[] }) {
  const alone = rest.length === 0;
  return (
    <div className={alone ? "" : "grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]"}>
      <div className={`card group ${alone ? "gap-x-12 lg:flex-row lg:items-center" : ""}`}>
        <Cover
          src={lead.photo}
          morph={lead.id}
          sizes="(min-width: 1024px) 52vw, 92vw"
          className={alone ? "lg:w-3/5" : ""}
        />
        <div className="flex min-w-0 flex-col gap-2 pt-6">
          <Tag category={lead.category} />
          <h3 className="title text-[clamp(1.625rem,2.5vw,2.25rem)] break-words">
            <CoveringLink article={lead} />
          </h3>
          <p className="max-w-2xl text-muted">{lead.description}</p>
          <div className="pt-2">
            <Byline article={lead} />
          </div>
        </div>
      </div>
      {!alone && (
        <ul className="rise">
          {rest.map((article) => (
            <li
              key={article.id}
              className="card group grid! grid-cols-[minmax(0,1fr)_6.5rem] gap-6 rounded-none border-t py-6 first:border-0 first:pt-0 sm:grid-cols-[minmax(0,1fr)_9rem]"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <Tag category={article.category} />
                <h3 className="heading text-lg break-words sm:text-xl">
                  <CoveringLink article={article} />
                </h3>
                <div className="pt-1.5">
                  <Byline article={article} />
                </div>
              </div>
              <Cover src={article.photo} morph={article.id} sizes="9rem" className="aspect-4/3 rounded-xl" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ArticleView({
  article,
  aside,
  children,
}: {
  article: WithPhoto<WithCategory<Article>> & Writer;
  aside?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <article>
      <header className="head">
        <span aria-hidden className="mesh" />
        <Path href="/blog" label="Articles">
          <Link href={href("/blog", { category: article.category.slug })} className="inline-flex min-h-11 items-center hover:underline">
            <Tag category={article.category} />
          </Link>
        </Path>
        <h1 className="title max-w-[26ch] text-[clamp(2rem,3.8vw,3.375rem)] break-words">{article.title}</h1>
        <p className="mt-4 max-w-3xl text-lg text-muted">{article.description}</p>
        <div className="mt-6">
          <Byline article={article}>
            <span className="text-muted">{readingMinutes(article.body)} min read</span>
          </Byline>
        </div>
      </header>
      <div className="columns">
        <div className="column">
          <Cover
            src={article.photo}
            morph={article.id}
            eager
            sizes="(min-width: 1024px) 60vw, 92vw"
            className="md:aspect-2/1"
          />
          <div className="max-w-[46rem]">
            <Markdown>{article.body}</Markdown>
          </div>
          {children}
        </div>
        {aside}
      </div>
    </article>
  );
}
