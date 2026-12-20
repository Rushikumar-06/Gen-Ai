import Link from "next/link";
import { ArticleFeature } from "@/components/article";
import { HomeSection, NextEvent, TeamRow } from "@/components/home";
import { ProjectCards } from "@/components/project";
import { Ribbon } from "@/components/ribbon";
import { Empty, Page } from "@/components/ui";
import { UpdateList } from "@/components/update";
import type { HomeSection as SectionId } from "@/lib/content";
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

  const rows: Record<SectionId, { href: string; content: React.ReactNode }> = {
    articles: {
      href: "/blog",
      content: articles.total > 0 && <ArticleFeature articles={articles.items.slice(0, 4)} />,
    },
    deadlines: {
      href: "/updates",
      content: deadlines.length > 0 && <UpdateList updates={deadlines} now={now} />,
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
      <section className={`hero ${showEvent ? "hero-event" : ""}`}>
        <Ribbon />
        <div className="ease-in">
          <h1 className="title max-w-[13ch] text-[clamp(2.75rem,5.4vw,6.25rem)]">{settings.headline}</h1>
          <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-muted 2xl:text-xl" style={step(1)}>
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
          <div className="ease-in max-lg:mt-12">
            <div style={step(3)}>
              <NextEvent event={event} now={now} />
            </div>
          </div>
        )}
      </section>
      {visible.map(({ id, title }) => (
        <HomeSection key={id} title={title} href={rows[id].href} mesh={id === "deadlines"}>
          {rows[id].content}
        </HomeSection>
      ))}
      {visible.length === 0 && (
        <section className="section">
          <Empty icon="article">Articles, projects and deadlines will show up here as the club adds them.</Empty>
        </section>
      )}
    </Page>
  );
}
