import Link from "next/link";
import { ArticleFeature } from "@/components/article";
import { Strands } from "@/components/branch";
import { ThreadRows } from "@/components/discussion";
import { EventRows } from "@/components/event";
import { BranchFinder, BranchSection, HomeSection, NextEvent, TeamRow, Welcome } from "@/components/home";
import { ProjectCards } from "@/components/project";
import { Ribbon } from "@/components/ribbon";
import { StudentGrid } from "@/components/student";
import { Empty, Headline, Page } from "@/components/ui";
import { UpdateList } from "@/components/update";
import type { HomeSection as SectionId } from "@/lib/content";
import { listThreads } from "@/lib/discussions";
import { getPerson } from "@/lib/person";
import {
  branchesAtWork,
  getSettings,
  latestAnnouncements,
  listArticles,
  listEvents,
  listMembers,
  listProjects,
  listStudents,
  nextDeadlines,
  nextEvent,
} from "@/lib/queries";
import { changesWanted } from "@/lib/submissions";

const MOST_BRANCHES = 8;

export default async function HomePage() {
  const now = new Date();
  const person = await getPerson();
  const place = { branch: person?.branch?.slug };
  const [settings, event, events, news, articles, deadlines, projects, members, branches, threads, students, changes] =
    await Promise.all([
      getSettings(),
      person ? null : nextEvent(now),
      listEvents({ ...place, past: false, page: 1, now }),
      person ? latestAnnouncements(place, 4) : [],
      listArticles({ page: 1 }),
      nextDeadlines(now, place),
      listProjects({ page: 1 }),
      listMembers({ take: 6 }),
      branchesAtWork(now),
      listThreads({ page: 1, take: 4 }),
      listStudents({ page: 1, take: 6 }),
      person ? changesWanted(person.id) : [],
    ]);

  const showEvent = !person && settings.heroEvent && event;
  const busiest =
    branches.length > MOST_BRANCHES
      ? branches.toSorted((a, b) => b.events.length - a.events.length).slice(0, MOST_BRANCHES)
      : branches;
  const coming = events.items.filter(({ id }) => !showEvent || id !== event.id).slice(0, 4);
  const rows: Record<SectionId, { href: string; content: React.ReactNode }> = {
    events: { href: "/events", content: !person && coming.length > 0 && <EventRows events={coming} now={now} photos /> },
    branches: { href: "/branches", content: branches.length > 1 && <Strands branches={busiest} now={now} /> },
    deadlines: { href: "/updates", content: deadlines.length > 0 && <UpdateList updates={deadlines} now={now} /> },
    articles: {
      href: "/blog",
      content: articles.total > 0 && <ArticleFeature articles={articles.items.slice(0, 4)} />,
    },
    discussions: { href: "/discussions", content: threads.total > 0 && <ThreadRows threads={threads.items} now={now} /> },
    projects: {
      href: "/projects",
      content: projects.total > 0 && <ProjectCards projects={projects.items.slice(0, 4)} heading="h3" row />,
    },
    students: { href: "/students", content: students.total > 0 && <StudentGrid students={students.items} /> },
    team: { href: "/about", content: members.length > 0 && <TeamRow members={members} /> },
  };
  const visible = settings.home.filter(({ id, visible }) => visible && rows[id].content);
  const at = place.branch ? `?branch=${place.branch}` : "";

  return (
    <Page arrivals>
      {person ? (
        <>
          <Welcome person={person} now={now} college={settings.college} changes={changes} />
          <div className={news.length > 0 ? "pair" : "contents"}>
            <BranchSection title="Coming up for you" href={`/events${at}`}>
              {coming.length > 0 ? (
                <EventRows events={coming} now={now} />
              ) : (
                <p className="text-muted">Nothing is scheduled for your branch yet.</p>
              )}
            </BranchSection>
            {news.length > 0 && (
              <BranchSection title="Announcements" href={`/updates${at}`}>
                <UpdateList updates={news} now={now} />
              </BranchSection>
            )}
          </div>
        </>
      ) : (
        <section className={`hero ${showEvent ? "hero-event" : ""}`}>
          <Ribbon />
          <div>
            <Headline text={settings.headline} className="max-w-[13ch] text-[clamp(2.75rem,5.4vw,6.25rem)]" />
            <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-muted 2xl:text-xl">{settings.intro}</p>
            <div className="mt-8 flex flex-wrap gap-3">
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
            <div className="card-in max-lg:mt-12">
              <NextEvent event={event} now={now} />
            </div>
          )}
        </section>
      )}
      {visible.map(({ id, title }) => (
        <HomeSection key={id} title={title} href={rows[id].href}>
          {rows[id].content}
        </HomeSection>
      ))}
      {!person && visible.length === 0 && !event && (
        <section className="section">
          <Empty icon="article">Events, articles and projects will show up here as the club adds them.</Empty>
        </section>
      )}
      {!person && branches.length > 0 && <BranchFinder clubName={settings.name} branches={branches} />}
    </Page>
  );
}
