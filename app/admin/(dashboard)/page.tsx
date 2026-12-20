import Link from "next/link";
import { AdminTitle } from "@/components/admin-ui";
import { DateTile } from "@/components/event";
import { Icon, iconFor } from "@/components/icon";
import { countContent, requireAdmin } from "@/lib/admin";
import { KIND_LABELS, KINDS } from "@/lib/content";
import { prisma } from "@/lib/prisma";
import { listEvents } from "@/lib/queries";
import { formatDateTime } from "@/lib/rules";

export default async function DashboardPage() {
  const admin = await requireAdmin();
  const [counts, unread, { items: events }, activity] = await Promise.all([
    Promise.all(KINDS.map(countContent)),
    prisma.message.count({ where: { readAt: null } }),
    listEvents({ past: false, page: 1, now: new Date() }),
    admin.role === "OWNER" ? prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 6 }) : [],
  ]);
  const next = events.slice(0, 4);
  const going = await prisma.registration.groupBy({
    by: ["eventId"],
    where: { eventId: { in: next.map(({ id }) => id) }, status: "CONFIRMED" },
    _count: true,
  });

  return (
    <>
      <AdminTitle title={`Hello, ${admin.name.split(" ")[0]}`}>
        {unread > 0 && (
          <Link href="/admin/inbox" className="button">
            <Icon name="mail" />
            {unread} unread {unread === 1 ? "message" : "messages"}
          </Link>
        )}
      </AdminTitle>
      <div className="columns">
        <div className="column">
          <section>
            <h2 className="heading mb-3 text-xl">Content</h2>
            <ul>
              {KINDS.map((kind, i) => (
                <li key={kind} className="flex items-center gap-4 border-t py-3">
                  <Icon name={iconFor(`/admin/${kind}`)} className="size-6 text-muted" />
                  <div className="min-w-0 flex-1">
                    <h3 className="heading text-lg">
                      <Link href={`/admin/${kind}`} className="underline-offset-4 hover:underline">
                        {KIND_LABELS[kind].many}
                      </Link>
                    </h3>
                    <p className="text-muted">
                      {counts[i].published} published
                      {counts[i].draft > 0 && (
                        <>
                          ,{" "}
                          <Link href={`/admin/${kind}?status=draft`} className="font-semibold text-hot">
                            {counts[i].draft} {counts[i].draft === 1 ? "draft" : "drafts"}
                          </Link>
                        </>
                      )}
                    </p>
                  </div>
                  <Link href={`/admin/${kind}/new`} className="button-quiet">
                    <Icon name="plus" />
                    New<span className="sr-only"> {KIND_LABELS[kind].one}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          {activity.length > 0 && (
            <section>
              <h2 className="heading mb-3 text-xl">Recent changes</h2>
              <ul>
                {activity.map((entry) => (
                  <li key={entry.id} className="border-t py-3">
                    <p className="break-words">
                      <span className="font-semibold">{entry.adminName}</span> {entry.action.toLowerCase()}{" "}
                      <span className="font-semibold">{entry.target}</span>
                    </p>
                    <p className="text-[0.9375rem] text-muted">{formatDateTime(entry.createdAt)}</p>
                  </li>
                ))}
              </ul>
              <Link href="/admin/activity" className="link mt-2 inline-flex min-h-11 items-center">
                All activity
              </Link>
            </section>
          )}
        </div>
        <section>
          <h2 className="heading mb-3 text-xl">Coming up</h2>
          {next.length === 0 && <p className="panel">No events are scheduled.</p>}
          <ul className="grid gap-4">
            {next.map((event) => {
              const count = going.find(({ eventId }) => eventId === event.id)?._count ?? 0;
              return (
                <li key={event.id} className="flex gap-4">
                  <DateTile date={event.startAt} className="h-18 w-16 bg-sunken" />
                  <div className="min-w-0">
                    <h3 className="font-semibold break-words">
                      <Link href={`/admin/events/${event.id}`} className="underline-offset-4 hover:underline">
                        {event.title}
                      </Link>
                    </h3>
                    {event.regMode === "SITE" ? (
                      <Link href={`/admin/events/${event.id}/attendees`} className="link inline-flex min-h-11 items-center">
                        {count}
                        {event.capacity ? ` of ${event.capacity} seats taken` : " registered"}
                      </Link>
                    ) : (
                      <p className="text-muted">No registrations on this site</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </>
  );
}
