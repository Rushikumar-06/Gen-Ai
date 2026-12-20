import Link from "next/link";
import { paint } from "@/components/cover";
import { DateTile } from "@/components/event";
import { Icon, iconFor, type IconName } from "@/components/icon";
import { countContent, requireAdmin } from "@/lib/admin";
import { KIND_LABELS, KINDS, type Color } from "@/lib/content";
import { prisma } from "@/lib/prisma";
import { listEvents } from "@/lib/queries";
import { formatDateTime } from "@/lib/rules";

const ACTIONS: { href: string; label: string; icon: IconName; color: Color }[] = [
  { href: "/admin/articles/new", label: "Write an article", icon: "article", color: "blue" },
  { href: "/admin/events/new", label: "Add an event", icon: "calendar", color: "orange" },
  { href: "/admin/updates/new", label: "Post an update", icon: "update", color: "green" },
];

const ROW = "group flex min-h-14 items-center gap-3.5 rounded-lg px-3 py-2 transition-colors hover:bg-sunken";

export default async function DashboardPage() {
  const admin = await requireAdmin();
  const [counts, unread, { items: events }, activity] = await Promise.all([
    Promise.all(KINDS.map(countContent)),
    prisma.message.count({ where: { readAt: null } }),
    listEvents({ past: false, page: 1, now: new Date() }),
    admin.role === "OWNER" ? prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 5 }) : [],
  ]);
  const next = events.slice(0, 4);
  const going = await prisma.registration.groupBy({
    by: ["eventId"],
    where: { eventId: { in: next.map(({ id }) => id) }, status: "CONFIRMED" },
    _count: true,
  });
  const waiting = [
    ...(unread > 0
      ? [{ href: "/admin/inbox", icon: "mail" as IconName, text: `${unread} unread ${unread === 1 ? "message" : "messages"}`, action: "Read" }]
      : []),
    ...KINDS.flatMap((kind, i) => {
      const { draft } = counts[i];
      if (!draft) return [];
      const name = draft === 1 ? KIND_LABELS[kind].one : kind === "members" ? "team members" : kind;
      return [{ href: `/admin/${kind}?status=draft`, icon: iconFor(`/admin/${kind}`), text: `${draft} draft ${name}`, action: "Finish" }];
    }),
  ];

  return (
    <>
      <h1 className="title text-[clamp(1.75rem,4vw,2.5rem)] break-words">Hello, {admin.name.split(" ")[0]}</h1>
      <ul className="ease-in mt-7 grid gap-4 sm:grid-cols-3">
        {ACTIONS.map(({ href, label, icon, color }, i) => (
          <li key={href} style={{ ...paint(color), "--i": i } as React.CSSProperties}>
            <Link
              href={href}
              className="group relative flex h-full items-center gap-4 overflow-hidden rounded-2xl bg-linear-135 from-(--ground) to-(--deep) p-5 text-(--on) transition-shadow hover:shadow-(--lift) sm:min-h-36 sm:flex-col sm:items-start sm:justify-between sm:p-6"
            >
              <Icon name={icon} className="size-8 transition-transform group-hover:scale-110" />
              <span className="title text-xl sm:text-2xl">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-8 grid items-start gap-6 lg:grid-cols-2 2xl:grid-cols-3">
        <section className="panel">
          <h2 className="heading mb-2 text-xl">Needs attention</h2>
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
                  <Icon name={icon} className="size-6 text-hot" />
                  <span className="min-w-0 flex-1 font-semibold">{text}</span>
                  <span className="font-semibold text-accent underline-offset-4 group-hover:underline">{action}</span>
                </Link>
              </li>
            ))}
          </ul>
          <h2 className="heading mt-6 mb-2 text-xl">On the site</h2>
          <ul className="-mx-3 grid grid-cols-2">
            {KINDS.map((kind, i) => (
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
        <section className="panel">
          <h2 className="heading mb-2 text-xl">Coming up</h2>
          {next.length === 0 && (
            <p className="py-2 text-muted">
              No events are scheduled.{" "}
              <Link href="/admin/events/new" className="link">
                Add one
              </Link>
            </p>
          )}
          <ul className="grid gap-4 pt-2">
            {next.map((event) => {
              const count = going.find(({ eventId }) => eventId === event.id)?._count ?? 0;
              return (
                <li key={event.id} className="flex gap-4">
                  <DateTile date={event.startAt} className="h-18 w-16 bg-accent-soft text-accent" />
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
        {admin.role === "OWNER" && (
          <section className="panel lg:max-2xl:col-span-2">
            <div className="-mt-2 flex items-center justify-between gap-4">
              <h2 className="heading text-xl">Recent changes</h2>
              <Link href="/admin/activity" className="link inline-flex min-h-11 items-center">
                See all
              </Link>
            </div>
            {activity.length === 0 && <p className="py-2 text-muted">Changes by you and other admins show up here.</p>}
            <ul>
              {activity.map((entry) => (
                <li key={entry.id} className="border-t py-3 first:border-0 first:pt-0">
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
    </>
  );
}
