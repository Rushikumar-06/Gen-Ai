import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { withdraw } from "@/app/(public)/submit/actions";
import { ReviewBadge } from "@/components/account";
import { ActionButton } from "@/components/action-button";
import { Markdown } from "@/components/markdown";
import { SubmitForm } from "@/components/submit-form";
import { Page, Path } from "@/components/ui";
import { SUBMIT_KINDS } from "@/lib/content";
import { requirePerson } from "@/lib/person";
import { formatDate } from "@/lib/rules";
import { kindOf, mySubmission, submitFields, submitValues } from "@/lib/submissions";

export const metadata: Metadata = { title: "Your submission" };

export default async function SubmissionPage({ params }: PageProps<"/submit/[kind]/[id]">) {
  const { kind: value, id } = await params;
  const kind = kindOf(value);
  if (!kind) notFound();
  const person = await requirePerson(`/submit/${kind}/${id}`);
  const item = await mySubmission(kind, id, person.id);
  if (!item) notFound();
  const { status, title, description, reviewNote, submittedAt } = item;
  const open = status === "SUBMITTED" || status === "CHANGES";
  const fields = open ? await submitFields(kind) : [];
  const word = SUBMIT_KINDS[kind].label.toLowerCase();

  return (
    <Page key={id}>
      <header className="head">
        <span aria-hidden className="mesh" />
        <Path href="/account" label="Your account" />
        <h1 className="title max-w-[28ch] text-[clamp(1.75rem,3.2vw,2.75rem)] break-words">{title}</h1>
        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
          <ReviewBadge status={status} />
          {submittedAt && <span>Sent {formatDate(submittedAt)}</span>}
        </p>
      </header>
      <div className="max-w-[46rem]">
        {reviewNote && (
          <section className={`mb-8 rounded-xl px-5 py-4 ${status === "CHANGES" ? "bg-hot-soft" : "bg-sunken"}`}>
            <h2 className="heading text-lg">
              {status === "CHANGES" ? "What the staff asked for" : "What the staff said"}
            </h2>
            <p className="mt-1 break-words whitespace-pre-line">{reviewNote}</p>
          </section>
        )}
        {status === "SUBMITTED" && (
          <p className="mb-8 text-lg">
            Your branch’s staff will read this {word}. You can still change it until they answer.
          </p>
        )}
        {status === "PUBLISHED" && (
          <p className="text-lg">
            It’s on the site.{" "}
            <Link href={"slug" in item ? `/${kind === "project" ? "projects" : "blog"}/${item.slug}` : `/updates/${id}`} className="link">
              Read it there
            </Link>
          </p>
        )}
        {status === "DRAFT" && <p className="text-lg">The staff took this {word} off the site.</p>}
        {open && (
          <SubmitForm
            key={status}
            kind={kind}
            id={id}
            fields={fields}
            defaults={submitValues(kind, item)}
            button={status === "CHANGES" ? "Send it again" : "Save changes"}
          />
        )}
        {status === "REJECTED" && (
          <section>
            <p className="mb-6 text-lg text-muted">{description}</p>
            {"body" in item && item.body && <Markdown>{item.body}</Markdown>}
            <p className="mt-8">
              <Link href={`/submit/${kind}`} className="button-quiet">
                {SUBMIT_KINDS[kind].title}
              </Link>
            </p>
          </section>
        )}
        {status !== "PUBLISHED" && status !== "DRAFT" && (
          <p className="mt-6 border-t pt-3">
            <ActionButton
              action={withdraw.bind(null, kind, id)}
              question={`Delete “${title}”? This can’t be undone.`}
              done="Deleted"
              goTo="/account"
              className="text-button text-danger"
            >
              Delete this {word}
            </ActionButton>
          </p>
        )}
      </div>
    </Page>
  );
}
