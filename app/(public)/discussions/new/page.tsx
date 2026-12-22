import type { Metadata } from "next";
import Link from "next/link";
import { ThreadForm } from "@/components/discussion-forms";
import { Empty, one, Page, Path } from "@/components/ui";
import { ABOUT, findSubject, listSubjects } from "@/lib/discussions";
import { requirePerson } from "@/lib/person";

export const metadata: Metadata = { title: "Start a discussion", robots: { index: false } };

export default async function NewDiscussionPage({ searchParams }: PageProps<"/discussions/new">) {
  const about = one((await searchParams).about);
  await requirePerson(about ? `/discussions/new?about=${about}` : "/discussions/new");
  const subject = about ? await findSubject(about) : null;
  const lists = subject ? null : await listSubjects();
  const subjects = lists
    ? (["event", "update", "article"] as const).flatMap((kind) =>
        lists[kind].length > 0
          ? [{ label: ABOUT[kind].label, items: lists[kind].map(({ id, title }) => ({ value: `${kind}:${id}`, title })) }]
          : [],
      )
    : [];
  return (
    <Page>
      <header className="head">
        <span aria-hidden className="mesh" />
        <Path href="/discussions" label="Discussions" />
        <h1 className="title text-[clamp(2rem,3.4vw,2.75rem)]">Start a discussion</h1>
        {subject && (
          <p className="mt-2 text-lg break-words text-muted">
            About <span className="font-semibold text-ink">{subject.title}</span>.{" "}
            <Link href="/discussions/new" className="link">
              Choose something else
            </Link>
          </p>
        )}
      </header>
      {subject || subjects.length > 0 ? (
        <div className="max-w-[46rem]">
          <ThreadForm key={about} about={subject ? about : null} subjects={subjects} />
        </div>
      ) : (
        <Empty icon="chat">
          Discussions are about the club’s events, hackathons and articles. There’s nothing published to talk about yet.
        </Empty>
      )}
    </Page>
  );
}
