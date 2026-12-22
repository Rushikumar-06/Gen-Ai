import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleCards } from "@/components/article";
import { Current } from "@/components/branch";
import { ThreadRows } from "@/components/discussion";
import { EventRows } from "@/components/event";
import { BranchSection, TeamRow } from "@/components/home";
import { ProjectCards } from "@/components/project";
import { StudentGrid } from "@/components/student";
import { Empty, Page, Path } from "@/components/ui";
import { UpdateList } from "@/components/update";
import { listThreads } from "@/lib/discussions";
import { getPerson } from "@/lib/person";
import {
  getBranch,
  listArticles,
  getSettings,
  listEvents,
  listMembers,
  listProjects,
  listStudents,
  listUpdates,
} from "@/lib/queries";

export async function generateMetadata({ params }: PageProps<"/branches/[slug]">): Promise<Metadata> {
  const branch = await getBranch((await params).slug);
  if (!branch) return { title: "Page not found" };
  const { college } = await getSettings();
  const { name, description, slug } = branch;
  const title = college ? `${name}, ${college}` : name;
  const text = description ?? `Events, articles and students from ${title}.`;
  return {
    title,
    description: text,
    alternates: { canonical: `/branches/${slug}` },
    openGraph: { title, description: text, images: [`/og/branches/${slug}`] },
  };
}

export default async function BranchPage({ params }: PageProps<"/branches/[slug]">) {
  const branch = await getBranch((await params).slug);
  if (!branch) notFound();
  const now = new Date();
  const own = { branch: branch.slug, only: true, page: 1 };
  const [settings, person, events, past, updates, articles, projects, students, members, threads] = await Promise.all([
    getSettings(),
    getPerson(),
    listEvents({ ...own, past: false, now }),
    listEvents({ ...own, past: true, now }),
    listUpdates(own),
    listArticles(own),
    listProjects(own),
    listStudents({ ...own, take: 6 }),
    listMembers(own),
    listThreads({ branch: branch.slug, page: 1, take: 4 }),
  ]);
  const posted = [...updates.featured, ...updates.items];
  const count = branch._count.people;
  const at = `?branch=${branch.slug}`;
  const comingUp = events.total > 0;
  const sections = [
    {
      title: comingUp ? "Coming up" : "Past events",
      href: `/events${at}${comingUp ? "" : "&tab=past"}`,
      more: comingUp ? events.total > 4 || past.total > 0 : past.total > 4,
      content: (comingUp || past.total > 0) && (
        <EventRows events={(comingUp ? events : past).items.slice(0, 4)} now={now} photos />
      ),
    },
    {
      title: "Announcements and opportunities",
      href: `/updates${at}`,
      more: posted.length > 4,
      content: posted.length > 0 && <UpdateList updates={posted.slice(0, 4)} now={now} full />,
    },
    {
      title: "Articles",
      href: `/blog${at}`,
      more: articles.total > 3,
      content: articles.total > 0 && <ArticleCards articles={articles.items.slice(0, 3)} heading="h3" />,
    },
    {
      title: "Projects",
      href: `/projects${at}`,
      more: projects.total > 3,
      content: projects.total > 0 && <ProjectCards projects={projects.items.slice(0, 3)} heading="h3" />,
    },
    {
      title: "Discussions",
      href: `/discussions${at}`,
      more: threads.total > 4,
      content: threads.total > 0 && <ThreadRows threads={threads.items} now={now} />,
    },
    {
      title: "Students",
      href: `/students${at}`,
      more: students.total > 6,
      content: students.total > 0 && <StudentGrid students={students.items} />,
    },
    {
      title: "Team",
      href: "/about",
      more: false,
      content: members.length > 0 && <TeamRow members={members} />,
    },
  ].filter(({ content }) => content);

  return (
    <Page key={branch.id}>
      <header className="head md:py-10!">
        <Current />
        <Path href="/branches" label="Branches" />
        <h1 className="title text-[clamp(1.75rem,9vw,2.25rem)] break-words sm:text-[clamp(2.25rem,5vw,4.25rem)]">{branch.name}</h1>
        <p className="mt-2 text-lg text-muted">
          {[settings.college, count > 0 && `${count} ${count === 1 ? "student" : "students"}`].filter(Boolean).join(", ")}
        </p>
        {branch.description && <p className="mt-4 max-w-xl text-lg break-words">{branch.description}</p>}
        {!person && (
          <p className="mt-6">
            <Link href={`/sign-up${at}`} className="button">
              Join {branch.name}
            </Link>
          </p>
        )}
      </header>
      {sections.map(({ title, href, more, content }) => (
        <BranchSection key={title} title={title} href={more ? href : null}>
          <div className={title === "Discussions" ? "" : "one-branch"}>{content}</div>
        </BranchSection>
      ))}
      {sections.length === 0 && (
        <div className="pt-10">
          <Empty icon="branch">
            {branch.name} hasn’t posted anything yet. Club-wide events and articles are on the{" "}
            <Link href="/" className="link">
              home page
            </Link>
            .
          </Empty>
        </div>
      )}
    </Page>
  );
}
