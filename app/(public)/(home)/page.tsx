import Link from "next/link";
import { ArticleCards } from "@/components/article";
import { DeadlineCards, HomeRow, NextEvent, TeamRow } from "@/components/home";
import { ProjectCards } from "@/components/project";
import { Empty, Page } from "@/components/ui";
import type { HomeSection } from "@/lib/content";
import { getSettings, listArticles, listMembers, listProjects, nextDeadlines, nextEvent } from "@/lib/queries";

const step = (i: number) => ({ "--i": i }) as React.CSSProperties;

export default async function HomePage() {
  const now = new Date();
  const [settings, event, articles, deadlines, projects, members] = await Promise.all([
    getSettings(),
    nextEvent(now),
    listArticles({ page: 1 }),
    nextDeadlines(now),
    listProjects(1),
    listMembers(6),
  ]);

  const rows: Record<HomeSection, { href: string; content: React.ReactNode }> = {
    articles: {
      href: "/blog",
      content: articles.total > 0 && <ArticleCards articles={articles.items.slice(0, 4)} heading="h3" row />,
    },
    deadlines: {
      href: "/updates",
      content: deadlines.length > 0 && <DeadlineCards updates={deadlines} now={now} />,
    },
    projects: {
      href: "/projects",
      content: projects.total > 0 && <ProjectCards projects={projects.items.slice(0, 4)} heading="h3" row />,
    },
    team: { href: "/about", content: members.length > 0 && <TeamRow members={members} /> },
  };
  const visible = settings.home.filter(({ id, visible }) => visible && rows[id].content);
  const showEvent = settings.heroEvent && event;

  return (
    <Page>
      <section className={`band ${showEvent ? "lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-center lg:gap-14 2xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]" : ""}`}>
        <div className="ease-in">
          <h1 className="title max-w-[15ch] text-[clamp(2.5rem,5vw,6rem)]">{settings.headline}</h1>
          <p className="mt-5 max-w-xl text-lg text-white/85 2xl:text-xl" style={step(1)}>
            {settings.intro}
          </p>
          <div className="mt-8 flex flex-wrap gap-3" style={step(2)}>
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
        {showEvent && (
          <div className="ease-in max-lg:mt-10">
            <div style={step(3)}>
              <NextEvent event={event} now={now} />
            </div>
          </div>
        )}
      </section>
      {visible.map(({ id, title }) => (
        <HomeRow key={id} title={title} href={rows[id].href}>
          {rows[id].content}
        </HomeRow>
      ))}
      {visible.length === 0 && (
        <div className="mt-12">
          <Empty>Articles, projects and deadlines will show up here as the club adds them.</Empty>
        </div>
      )}
    </Page>
  );
}
