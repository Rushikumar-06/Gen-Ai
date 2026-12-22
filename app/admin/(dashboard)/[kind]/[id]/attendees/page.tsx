import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelPlace, deleteRegistration } from "@/app/admin/manage-actions";
import { ActionButton } from "@/components/action-button";
import { AdminTitle, Badge } from "@/components/admin-ui";
import { AttendanceToggle } from "@/components/attendance-toggle";
import { BranchName } from "@/components/branch";
import { Icon } from "@/components/icon";
import { Empty, href, one, pageNumber, Pagination, SearchField, Tabs } from "@/components/ui";
import { ADMIN_PAGE_SIZE, adminPage, getContent } from "@/lib/admin";
import { ATTENDEE_STATUSES, attendeeFilter, countAttendees, type AttendeeStatus } from "@/lib/attendees";
import { prisma } from "@/lib/prisma";
import { BRANCH } from "@/lib/queries";
import { formatDateTime } from "@/lib/rules";

export const metadata: Metadata = { title: "Attendees" };

const TONES = { CONFIRMED: "good", WAITLISTED: "hot", CANCELLED: "quiet" } as const;

export default async function AttendeesPage({ params, searchParams }: PageProps<"/admin/[kind]/[id]/attendees">) {
  const { kind, id } = await params;
  const content = kind === "events" ? await getContent("events", id) : null;
  if (content?.kind !== "events") notFound();
  const event = content.item;

  const search = await searchParams;
  const query = one(search.q).trim().slice(0, 100);
  const status = (Object.keys(ATTENDEE_STATUSES) as AttendeeStatus[]).find((value) => value === one(search.status));
  const page = pageNumber(search.page);
  const where = attendeeFilter(id, query, status);
  const [people, total, counts] = await Promise.all([
    prisma.registration.findMany({
      where,
      include: BRANCH,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      ...adminPage(page),
    }),
    prisma.registration.count({ where }),
    countAttendees(id),
  ]);
  const path = `/admin/events/${id}/attendees`;
  const everyone = counts.CONFIRMED + counts.WAITLISTED + counts.CANCELLED;

  return (
    <>
      <AdminTitle
        title="Attendees"
        note={`${event.title}, ${formatDateTime(event.startAt)}`}
        back={{ href: "/admin/events", label: "Events" }}
      >
        <Link href={`/admin/events/${id}`} className="button-quiet">
          Edit event
        </Link>
        {everyone > 0 && (
          <a href={`${path}/export`} download className="button-quiet">
            <Icon name="download" />
            Download CSV
          </a>
        )}
      </AdminTitle>
      <dl className="panel mb-8 grid gap-6 sm:grid-cols-3">
        {[
          ["Seats taken", event.capacity ? `${counts.CONFIRMED} of ${event.capacity}` : counts.CONFIRMED],
          ["On the waitlist", counts.WAITLISTED],
          ["Came to the event", counts.attended],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-muted">{label}</dt>
            <dd className="title text-4xl">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Tabs
          label="Status"
          items={[
            { href: href(path, { q: query }), label: `Everyone (${everyone})`, active: !status },
            ...Object.entries(ATTENDEE_STATUSES).map(([value, label]) => ({
              href: href(path, { q: query, status: value }),
              label: `${label} (${counts[value as AttendeeStatus]})`,
              active: value === status,
            })),
          ]}
        />
        <SearchField path={path} query={query} label="Search attendees" hidden={{ status }} />
      </div>
      {people.length === 0 && (
        <Empty icon="people">
          {query || status
            ? "Nobody matches."
            : event.regMode === "SITE"
              ? "Nobody has registered yet."
              : "This event doesn’t take registrations on this site. Choose “Form on this site” in the event to collect them here."}
        </Empty>
      )}
      <ul className="list empty:hidden">
        {people.map((person) => (
          <li key={person.id} className="flex flex-wrap items-start justify-between gap-x-8 gap-y-2 sm:px-6!">
            <div className="min-w-0 break-words">
              <h2 className="heading text-lg">
                {person.name} <Badge tone={TONES[person.status]}>{ATTENDEE_STATUSES[person.status]}</Badge>
              </h2>
              <p className="mt-1 flex flex-wrap gap-x-4">
                <a className="link" href={`mailto:${person.email}`}>
                  {person.email}
                </a>
                {person.phone && (
                  <a className="link" href={`tel:${person.phone.replace(/[^\d+]/g, "")}`}>
                    {person.phone}
                  </a>
                )}
                {person.branch && <BranchName branch={person.branch} />}
                {person.course && <span>{person.course}</span>}
              </p>
              {person.answer && (
                <p className="mt-1">
                  <span className="text-muted">{event.regQuestion ?? "Answer"}</span> {person.answer}
                </p>
              )}
              <p className="mt-1 text-[0.9375rem] text-muted">Registered {formatDateTime(person.createdAt)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-5">
              {person.status === "CONFIRMED" && (
                <AttendanceToggle id={person.id} name={person.name} here={person.attendedAt !== null} />
              )}
              {person.status !== "CANCELLED" && (
                <ActionButton
                  action={cancelPlace.bind(null, person.id)}
                  question={`Cancel ${person.name}’s place? The next person on the waitlist gets the seat.`}
                  done="Place cancelled"
                >
                  Cancel place<span className="sr-only"> for {person.name}</span>
                </ActionButton>
              )}
              <ActionButton
                action={deleteRegistration.bind(null, person.id)}
                question={`Delete ${person.name}’s registration and details? This can’t be undone.`}
                done="Registration deleted"
                className="text-button text-danger"
              >
                Delete<span className="sr-only"> {person.name}</span>
              </ActionButton>
            </div>
          </li>
        ))}
      </ul>
      <Pagination path={path} params={{ q: query, status }} page={page} total={total} size={ADMIN_PAGE_SIZE} />
    </>
  );
}
