import Link from "next/link";
import { ArticleGrid } from "@/components/article";
import { DateBlock } from "@/components/event";
import { Deadline } from "@/components/update";
import { listArticles, listEvents, nextDeadlines } from "@/lib/queries";
import { formatDateTime } from "@/lib/rules";

export const dynamic = "force-dynamic";

const HEADLINE = [
  ["Learn", "bg-sky"],
  [" gener", "bg-peach"],
  ["ative", "bg-mint"],
  [" AI", "bg-yellow"],
  [" by", "bg-lilac"],
  [" building", "bg-pink"],
  [" with", "bg-sky"],
  [" it", "bg-mint"],
  [".", "bg-peach"],
];

export default async function HomePage() {
  const now = new Date();
  const [events, deadlines, articles] = await Promise.all([
    listEvents({ past: false, page: 1, now }),
    nextDeadlines(now),
    listArticles({ query: "", page: 1 }),
  ]);
  const next = events.items[0];

  return (
    <div className="shell">
      <section className="grid gap-x-12 gap-y-10 pt-10 sm:pt-16 lg:grid-cols-12">
        <h1 className="text-[clamp(2.9rem,9.2vw,7.25rem)] leading-[1.32] font-extrabold tracking-[-0.035em] lg:col-span-12">
          <span className="sr-only">Learn generative AI by building with it.</span>
          <span aria-hidden>
            {HEADLINE.map(([text, tint], i) => (
              <span key={i} className={`token ${tint}`} style={{ "--i": i } as React.CSSProperties}>
                {text}
              </span>
            ))}
          </span>
        </h1>
        <div className="lg:col-span-5">
          <p className="text-xl leading-relaxed">
            We&rsquo;re a student club. We run hackathons and workshops, write up what we learn, and
            keep track of competitions worth entering.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link className="button" href="/events">
              See events
            </Link>
            <Link className="button-quiet" href="/blog">
              Read articles
            </Link>
          </div>
        </div>
        <div className="rounded-md bg-ink p-6 text-white sm:p-8 lg:col-span-7">
          <h2 className="text-lg font-semibold">
            {next && next.startAt <= now ? "Happening now" : "Next event"}
          </h2>
          {next ? (
            <div className="mt-5 flex gap-5 sm:gap-7">
              <DateBlock date={next.startAt} className="bg-yellow text-ink" />
              <div className="min-w-0">
                <h3 className="text-2xl leading-tight font-bold sm:text-3xl">
                  <Link
                    href={`/events/${next.slug}`}
                    className="underline decoration-2 underline-offset-4 outline-white hover:bg-white hover:text-ink"
                  >
                    {next.title}
                  </Link>
                </h3>
                <p className="mt-3">{formatDateTime(next.startAt)}</p>
                <p className="mt-3 line-clamp-2">{next.description}</p>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-xl">
              Nothing is scheduled yet.{" "}
              <Link href="/events?tab=past" className="underline underline-offset-4 outline-white">
                Look at past events
              </Link>
            </p>
          )}
        </div>
      </section>

      {deadlines.length > 0 && (
        <section className="mt-20">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="text-3xl font-extrabold tracking-tight">Deadlines coming up</h2>
            <Link className="link" href="/updates">
              All updates
            </Link>
          </div>
          <ul className="mt-6">
            {deadlines.map((update) => (
              <li
                key={update.id}
                className="grid gap-2 border-t border-line py-5 md:grid-cols-[1fr_24rem] md:gap-8"
              >
                <h3 className="text-lg font-bold">
                  <a
                    href={update.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-2 underline-offset-4 hover:bg-yellow"
                  >
                    {update.title}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </h3>
                <Deadline deadline={update.deadline} now={now} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {articles.items.length > 0 && (
        <section className="mt-20">
          <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="text-3xl font-extrabold tracking-tight">Latest articles</h2>
            <Link className="link" href="/blog">
              All articles
            </Link>
          </div>
          <ArticleGrid articles={articles.items.slice(0, 3)} heading="h3" />
        </section>
      )}
    </div>
  );
}
