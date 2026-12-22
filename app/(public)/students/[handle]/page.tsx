import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleCards } from "@/components/article";
import { Avatar } from "@/components/avatar";
import { BranchName, Current } from "@/components/branch";
import { Icon } from "@/components/icon";
import { Share } from "@/components/share";
import { Entries } from "@/components/student";
import { JsonLd, Page, Path } from "@/components/ui";
import type { Entry } from "@/lib/content";
import { getPerson } from "@/lib/person";
import { getStudent } from "@/lib/queries";
import { formatDate } from "@/lib/rules";
import { absolute } from "@/lib/site";

const LINKS = [
  ["githubUrl", "GitHub"],
  ["linkedinUrl", "LinkedIn"],
  ["websiteUrl", "Website"],
] as const;

export async function generateMetadata({ params }: PageProps<"/students/[handle]">): Promise<Metadata> {
  const student = await getStudent((await params).handle);
  if (!student) return { title: "Page not found" };
  const { handle, headline, bio, person } = student;
  const description = headline ?? bio?.slice(0, 160) ?? `${person.name}’s profile`;
  return {
    title: person.name,
    description,
    alternates: { canonical: `/students/${handle}` },
    openGraph: { type: "profile", title: person.name, description, images: [`/og/students/${handle}`] },
  };
}

export default async function StudentPage({ params }: PageProps<"/students/[handle]">) {
  const [student, viewer] = await Promise.all([params.then(({ handle }) => getStudent(handle)), getPerson()]);
  if (!student) notFound();
  const { person, headline, bio, skills, articles, events, handle } = student;
  const entries = student.entries as Entry[];
  const links = LINKS.flatMap(([key, label]) => (student[key] ? [{ label, href: student[key] }] : []));
  const url = absolute(`/students/${handle}`);
  const empty = !bio && entries.length === 0 && articles.length === 0;

  return (
    <Page key={person.id}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ProfilePage",
          mainEntity: {
            "@type": "Person",
            name: person.name,
            description: headline ?? undefined,
            url,
            sameAs: links.map(({ href }) => href),
            knowsAbout: skills,
          },
        }}
      />
      <header className="head">
        {person.branch && <Current color={person.branch.color} className="max-md:h-40" />}
        <Path href="/students" label="Students" />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4 pb-2">
          <Avatar name={person.name} color={person.branch?.color} size={96} />
          <div className="min-w-0 flex-1 basis-64">
            <h1 className="title text-[clamp(2rem,3.8vw,3.25rem)] break-words">{person.name}</h1>
            {headline && <p className="mt-1.5 text-lg break-words">{headline}</p>}
            {person.branch && (
              <p className="mt-1 text-muted">
                <BranchName branch={person.branch} link />
                <span className="ml-3">{person.branch.college}</span>
              </p>
            )}
          </div>
        </div>
        {(links.length > 0 || viewer?.id === person.id) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {links.map(({ label, href }) => (
              <a
                key={label}
                className="button-quiet"
                href={href}
                target="_blank"
                rel="nofollow ugc noopener noreferrer me"
              >
                {label}
                <Icon name="external" className="size-4" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ))}
            {viewer?.id === person.id && (
              <Link href="/account/profile" className="button">
                Edit your profile
              </Link>
            )}
          </div>
        )}
      </header>
      <div className="columns">
        <div className="column">
          {bio && <p className="max-w-[46rem] text-lg leading-relaxed break-words whitespace-pre-line">{bio}</p>}
          <Entries entries={entries} />
          {empty && <p className="text-lg text-muted">{person.name} hasn’t added anything here yet.</p>}
        </div>
        <aside className="grid gap-8 lg:sticky lg:top-8">
          {skills.length > 0 && (
            <section>
              <h2 className="heading mb-3 text-lg">Skills</h2>
              <ul className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <li key={skill} className="min-w-0">
                    <Link
                      href={`/students?q=${encodeURIComponent(skill)}`}
                      className="chip min-h-9 max-w-full hover:border-control"
                    >
                      <span className="truncate">{skill}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {events.length > 0 && (
            <section>
              <h2 className="heading mb-1 text-lg">Took part in</h2>
              <ul>
                {events.map((event) => (
                  <li key={event.slug} className="border-t py-2.5 first:border-0">
                    <Link href={`/events/${event.slug}`} className="font-semibold underline-offset-4 hover:underline">
                      {event.title}
                    </Link>
                    <p className="text-[0.9375rem] text-muted">{formatDate(event.startAt)}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Share url={url} title={person.name} />
        </aside>
      </div>
      {articles.length > 0 && (
        <section className="section mt-14">
          <h2 className="title mb-8 text-[clamp(1.5rem,2.6vw,2.125rem)]">Articles</h2>
          <ArticleCards articles={articles} heading="h3" />
        </section>
      )}
    </Page>
  );
}
