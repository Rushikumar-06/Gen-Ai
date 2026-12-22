import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SubmitForm } from "@/components/submit-form";
import { Page, Path } from "@/components/ui";
import { SUBMIT_KINDS } from "@/lib/content";
import { requirePerson } from "@/lib/person";
import { kindOf, submitFields } from "@/lib/submissions";

const BACK = {
  article: { href: "/blog", label: "Articles" },
  project: { href: "/projects", label: "Projects" },
  opportunity: { href: "/updates", label: "Updates" },
};

export async function generateMetadata({ params }: PageProps<"/submit/[kind]">): Promise<Metadata> {
  const kind = kindOf((await params).kind);
  return { title: kind ? SUBMIT_KINDS[kind].title : "Page not found" };
}

export default async function SubmitPage({ params }: PageProps<"/submit/[kind]">) {
  const kind = kindOf((await params).kind);
  if (!kind) notFound();
  const person = await requirePerson(`/submit/${kind}`);
  const fields = await submitFields(kind);
  const { title, note } = SUBMIT_KINDS[kind];
  return (
    <Page key={kind}>
      <header className="head">
        <span aria-hidden className="mesh" />
        <Path {...BACK[kind]} />
        <h1 className="title text-[clamp(2rem,3.4vw,2.75rem)]">{title}</h1>
        <p className="mt-2 max-w-2xl text-muted">
          {note}. {person.branch ? `The ${person.branch.name} staff` : "The club’s staff"} read it first, then publish it
          with your name on it.
        </p>
      </header>
      <SubmitForm
        kind={kind}
        id={null}
        fields={fields}
        defaults={Object.fromEntries(fields.map(({ name }) => [name, name === "builders" ? person.name : ""]))}
        button="Send for review"
      />
    </Page>
  );
}
