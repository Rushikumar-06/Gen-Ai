import Link from "next/link";
import { Feed } from "@/components/feed";
import { Generator } from "@/components/generator";
import { DeadlineList, NextEvent, TeamList, TopicList } from "@/components/home";
import { Empty, href, one, Page, Tabs } from "@/components/ui";
import type { HomeSection } from "@/lib/content";
import {
  FEED_KINDS,
  getSettings,
  listFeed,
  listMembers,
  listTopics,
  nextDeadlines,
  nextEvent,
  type FeedKind,
} from "@/lib/queries";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const show = (Object.keys(FEED_KINDS) as FeedKind[]).find((kind) => kind === one(params.show));
  const cursor = Number(one(params.before)) || 0;
  const before = cursor > 0 && cursor < 8.64e15 ? new Date(cursor) : undefined;
  const now = new Date();
  const [settings, feed, event, deadlines, topics, members] = await Promise.all([
    getSettings(),
    listFeed({ show, before }),
    nextEvent(now),
    nextDeadlines(now),
    listTopics(),
    listMembers(6),
  ]);

  const content: Record<HomeSection, React.ReactNode> = {
    latest: (
      <>
        <Tabs
          label="Show"
          items={[
            { href: "/", label: "Everything", active: !show },
            ...Object.entries(FEED_KINDS).map(([kind, label]) => ({
              href: href("/", { show: kind }),
              label,
              active: kind === show,
            })),
          ]}
        />
        <div className="mt-6">
          {feed.entries.length > 0 ? (
            <Feed entries={feed.entries} now={now} />
          ) : (
            <Empty>{before ? "You’ve reached the end." : "Nothing here yet. New posts will show up here."}</Empty>
          )}
        </div>
        <div className="flex flex-wrap gap-3 border-t pt-6 empty:hidden">
          {before && (
            <Link className="button-quiet" href={href("/", { show })}>
              Back to the newest
            </Link>
          )}
          {feed.next && (
            <Link className="button-quiet" href={href("/", { show, before: feed.next })}>
              Older posts
            </Link>
          )}
        </div>
      </>
    ),
    event: event && <NextEvent event={event} now={now} />,
    deadlines: deadlines.length > 0 && <DeadlineList updates={deadlines} now={now} />,
    topics: topics.length > 0 && <TopicList topics={topics} />,
    team: members.length > 0 && <TeamList members={members} />,
  };

  const sections = settings.home
    .map((section, order) => ({ ...section, order }))
    .filter(({ id, visible }) => visible && content[id]);
  const render = ({ id, title, order }: (typeof sections)[number]) => (
    <section key={id} style={{ order }}>
      <h2 className="heading mb-4 text-xl">{title}</h2>
      {content[id]}
    </section>
  );
  const main = sections.filter(({ id }) => id === "latest");
  const side = sections.filter(({ id }) => id !== "latest");

  return (
    <Page>
      {!before && (
        <section className="mb-12 grid items-stretch gap-x-10 gap-y-8 lg:mb-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <div className="lg:py-4">
            <h1 className="title stream text-[clamp(2.5rem,5.4vw,4.5rem)]">
              {settings.headline.split(/(?<= )/).map((word, i) => (
                <span key={i} style={{ "--i": i } as React.CSSProperties}>
                  {word}
                </span>
              ))}
              <i aria-hidden className="caret" />
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted">{settings.intro}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              {settings.primaryLabel && (
                <Link className="button" href={settings.primaryHref}>
                  {settings.primaryLabel}
                </Link>
              )}
              {settings.secondaryLabel && (
                <Link className="button-quiet" href={settings.secondaryHref}>
                  {settings.secondaryLabel}
                </Link>
              )}
            </div>
          </div>
          <Generator className="min-h-60 lg:min-h-[21rem]" />
        </section>
      )}
      <div className={main.length && side.length ? "columns" : "grid gap-12"}>
        {main.length > 0 && <div className="column">{main.map(render)}</div>}
        {side.length > 0 && (
          <div className={main.length ? "column" : "grid gap-12 sm:grid-cols-2"}>{side.map(render)}</div>
        )}
      </div>
    </Page>
  );
}
