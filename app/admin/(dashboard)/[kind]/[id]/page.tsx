import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { deleteContent } from "@/app/admin/actions";
import { ActionButton } from "@/components/action-button";
import { AdminTitle } from "@/components/admin-ui";
import { ContentForm } from "@/components/content-form";
import { formFields, getContent, parseKind, toFormValues } from "@/lib/admin";
import { KIND_LABELS, SUBMIT_KINDS } from "@/lib/content";
import { prisma } from "@/lib/prisma";
import { isInReview } from "@/lib/submissions";

export async function generateMetadata({ params }: PageProps<"/admin/[kind]/[id]">): Promise<Metadata> {
  return { title: `Edit ${KIND_LABELS[parseKind((await params).kind)].one}` };
}

export default async function EditContentPage({ params }: PageProps<"/admin/[kind]/[id]">) {
  const { kind: kindParam, id } = await params;
  const kind = parseKind(kindParam);
  const [{ item }, fields, registrations] = await Promise.all([
    getContent(kind, id),
    formFields(kind),
    kind === "events" ? prisma.registration.count({ where: { eventId: id, status: { not: "CANCELLED" } } }) : 0,
  ]);
  if (isInReview(item.status)) {
    const sent = Object.entries(SUBMIT_KINDS).find(([, submit]) => submit.kind === kind);
    redirect(`/admin/submissions/${sent?.[0]}/${id}`);
  }
  const title = "title" in item ? item.title : item.name;
  return (
    <>
      <AdminTitle
        title={`Edit ${KIND_LABELS[kind].one}`}
        back={{ href: `/admin/${kind}`, label: KIND_LABELS[kind].many }}
      >
        {kind === "events" && (
          <Link href={`/admin/events/${id}/attendees`} className="button-quiet">
            Attendees ({registrations})
          </Link>
        )}
        <ActionButton
          action={deleteContent.bind(null, kind, id)}
          question={`Delete “${title}”?${registrations ? ` This also deletes its ${registrations} registrations.` : ""} This can’t be undone.`}
          done={`Deleted the ${KIND_LABELS[kind].one}`}
          goTo={`/admin/${kind}`}
          className="button-quiet text-danger"
        >
          Delete
        </ActionButton>
      </AdminTitle>
      <ContentForm kind={kind} fields={fields} id={id} status={item.status} defaults={toFormValues(kind, item)} />
    </>
  );
}
