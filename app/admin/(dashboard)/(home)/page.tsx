import Link from "next/link";
import { AdminTitle } from "@/components/admin-ui";
import { DateTile } from "@/components/event";
import { Icon, iconFor, type IconName } from "@/components/icon";
import { isSuper, kindsOf } from "@/lib/access";
import { countContent, requireAdmin } from "@/lib/admin";
import { KIND_LABELS, type Kind } from "@/lib/content";
import { countReported } from "@/lib/discussions";
import { prisma } from "@/lib/prisma";
import { listEvents } from "@/lib/queries";
import { formatDateTime, greeting } from "@/lib/rules";
import { countWaiting } from "@/lib/submissions";

const ACTIONS: { kind: Kind; label: string; note: string }[] = [
  { kind: "articles", label: "Write an article", note: "A tutorial, write-up or notes" },
  { kind: "events", label: "Add an event", note: "With registration if you need it" },
  { kind: "updates", label: "Post an update", note: "An announcement, hackathon or deadline" },
];

const ROW = "group flex min-h-12 items-center gap-3.5 rounded-lg px-3 py-2 transition-colors hover:bg-sunken";

export default async function DashboardPage() {
  const admin = await requireAdmin();
  const all = isSuper(admin);
  const kinds = kindsOf(admin);
  const now = new Date();
  const [counts, submissions, reports, unread, { items: events }, activity, homeless] = await Promise.all([
    Promise.all(kinds.map(countContent)),
    countWaiting(admin),
    countReported(admin),
    all ? prisma.message.count({ where: { readAt: null } }) : 0,
    kinds.includes("events")
      ? listEvents({ past: false, page: 1, now, branch: all ? undefined : admin.branch?.slug, only: true })
      : { items: [] },
    all ? prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 5 }) : [],
    all ? prisma.branch.count() : 1,
  ]);
  const next = events.slice(0, 4);
  const going = await prisma.registration.groupBy({
    by: ["eventId"],
    where: { eventId: { in: next.map(({ id }) => id) }, status: "CONFIRMED" },
    _count: true,
  });
  const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
  const waiting: { href: string; icon: IconName; text: string; action: string }[] = [
    ...(homeless === 0
      ? [{ href: "/admin/branches", icon: "branch" as const, text: "Sign-up is closed until you add a branch", action: "Add" }]
      : []),
    ...(submissions > 0
      ? [{ href: "/admin/submissions", icon: "review" as const, text: `${plural(submissions, "submission")} to review`, action: "Review" }]
      : []),
    ...(reports > 0
      ? [{ href: "/admin/discussions", icon: "flag" as const, text: `${plural(reports, "reported post")}`, action: "Look" }]
      : []),
    ...(unread > 0
      ? [{ href: "/admin/inbox", icon: "mail" as const, text: plural(unread, "unread message"), action: "Read" }]
      : []),
    ...kinds.flatMap((kind, i) => {
      const { draft } = counts[i];
      if (!draft) return [];
      const name = draft === 1 ? KIND_LABELS[kind].one : kind === "members" ? "team members" : kind;
      return [{ href: `/admin/${kind}?status=draft`, icon: iconFor(`/admin/${kind}`), text: `${draft} draft ${name}`, action: "Finish" }];
    }),
  ];

  return (
    <>
      <AdminTitle
        title={`${greeting(now)}, ${admin.name.split(" ")[0]}`}
        note={admin.branch && !all ? `You look after ${admin.branch.name}, ${admin.branch.college}.` : undefined}
        mesh
      />
      <div className="columns">
        <div className="column">
          <section className="max-lg:order-first">
            <h2 className="heading mb-1 text-xl">Needs attention</h2>
            {waiting.length === 0 && (
              <p className="flex items-center gap-3 py-2 text-muted">
                <Icon name="check" className="size-6 text-good" />
                You’re all caught up.
              </p>
            )}
            <ul className="-mx-3">
              {waiting.map(({ href, icon, text, action }) => (
                <li key={href}>
                  <Link href={href} className={ROW}>
                    <Icon name={icon} className="size-5 text-hot" />
                    <span className="min-w-0 flex-1 font-semibold">{text}</span>
                    <span className="font-semibold text-accent underline-offset-4 group-hover:underline">{action}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          {kinds.includes("events") && (
            <section>
              <h2 className="heading mb-1 text-xl">Coming up</h2>
              {next.length === 0 && (
                <p className="py-2 text-muted">
                  No events are scheduled.{" "}
                  <Link href="/admin/events/new" className="link">
                    Add one
                  </Link>
                </p>
              )}
              <ul className="rows">
                {next.map((event) => {
                  const count = going.find(({ eventId }) => eventId === event.id)?._count ?? 0;
                  return (
                    <li key={event.id} className="flex items-center gap-5">
                      <DateTile date={event.startAt} />
                      <div className="min-w-0 flex-1">
                        <h3 className="heading text-lg break-words">
                          <Link href={`/admin/events/${event.id}`} className="underline-offset-4 hover:underline">
                            {event.title}
                          </Link>
                        </h3>
                        {event.regMode === "SITE" ? (
                          <Link
                            href={`/admin/events/${event.id}/attendees`}
                            className="link inline-flex min-h-11 items-center"
                          >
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
          )}
          {all && activity.length > 0 && (
            <section>
              <div className="flex items-center justify-between gap-4">
                <h2 className="heading text-xl">Recent changes</h2>
                <Link href="/admin/activity" className="link inline-flex min-h-11 items-center">
                  See all
                </Link>
              </div>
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
            </section>
          )}
        </div>
        <aside className="grid gap-8 max-lg:order-first">
          <ul className="list">
            {ACTIONS.filter(({ kind }) => kinds.includes(kind)).map(({ kind, label, note }) => (
              <li key={kind} className="group flex items-center gap-4">
                <Icon name={iconFor(`/admin/${kind}`)} className="size-6 text-accent" />
                <span className="min-w-0 flex-1">
                  <Link href={`/admin/${kind}/new`} className="heading block text-lg after:absolute after:inset-0">
                    {label}
                  </Link>
                  <span className="block text-[0.9375rem] text-muted">{note}</span>
                </span>
                <Icon name="plus" className="size-5 text-muted transition-colors group-hover:text-ink" />
              </li>
            ))}
          </ul>
          <section className="max-lg:hidden">
            <h2 className="heading mb-1 text-xl">On the site</h2>
            <ul className="-mx-3">
              {kinds.map((kind, i) => (
                <li key={kind}>
                  <Link href={`/admin/${kind}`} className={`${ROW} min-h-11!`}>
                    <Icon name={iconFor(`/admin/${kind}`)} className="size-5 text-muted" />
                    <span className="min-w-0 truncate">{KIND_LABELS[kind].many}</span>
                    <span className="ml-auto font-semibold">{counts[i].published}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
