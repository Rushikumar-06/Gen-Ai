import type { Metadata } from "next";
import Link from "next/link";
import { AccountHead, ReviewBadge } from "@/components/account";
import { DateTile, PLACE } from "@/components/event";
import { Icon } from "@/components/icon";
import { Page } from "@/components/ui";
import { SUBMIT_KINDS } from "@/lib/content";
import { requirePerson } from "@/lib/person";
import { prisma } from "@/lib/prisma";
import { formatDate, formatTime, formatWeekday, isPastEvent } from "@/lib/rules";
import { mySubmissions } from "@/lib/submissions";

export const metadata: Metadata = { title: "Your account" };

export default async function AccountPage() {
  const person = await requirePerson("/account");
  const now = new Date();
  const [submissions, registrations] = await Promise.all([
    mySubmissions(person.id),
    prisma.registration.findMany({
      where: { personId: person.id, status: { not: "CANCELLED" } },
      select: { code: true, status: true, event: { select: { title: true, startAt: true, endAt: true, venue: true } } },
      orderBy: { event: { startAt: "desc" } },
      take: 50,
    }),
  ]);
  const coming = registrations.filter(({ event }) => !isPastEvent(event, now)).reverse();
  const past = registrations.filter(({ event }) => isPastEvent(event, now));
  const { profile } = person;

  return (
    <Page>
      <AccountHead person={person} page="overview" />
      <div className="columns">
        <div className="column">
          <section>
            <h2 className="heading text-2xl">What you’ve sent</h2>
            {submissions.length === 0 ? (
              <p className="mt-2 text-muted">
                Nothing yet. Your branch’s staff read what you send, then publish it with your name on it.
              </p>
            ) : (
              <ul className="rows">
                {submissions.map(({ id, kind, title, status, submittedAt, href }) => (
                  <li key={id} className="group flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5">
                    <div className="min-w-0">
                      <h3 className="heading text-lg break-words">
                        <Link
                          href={status === "PUBLISHED" ? href : `/submit/${kind}/${id}`}
                          className="after:absolute after:inset-0"
                        >
                          {title}
                        </Link>
                      </h3>
                      <p className="text-[0.9375rem] text-muted">
                        {kind === "article" ? "Article" : "Opportunity"}
                        {submittedAt && `, sent ${formatDate(submittedAt)}`}
                      </p>
                    </div>
                    <ReviewBadge status={status} />
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 flex flex-wrap gap-2.5">
              {Object.entries(SUBMIT_KINDS).map(([kind, { title }]) => (
                <Link key={kind} href={`/submit/${kind}`} className="button-quiet">
                  <Icon name={kind === "article" ? "article" : "update"} />
                  {title}
                </Link>
              ))}
            </p>
          </section>
          <section>
            <h2 className="heading text-2xl">Your events</h2>
            {coming.length === 0 && (
              <p className="mt-2 text-muted">
                You’re not registered for anything coming up.{" "}
                <Link href="/events" className="link">
                  See events
                </Link>
              </p>
            )}
            <ul className="rows empty:hidden">
              {coming.map(({ code, status, event }) => (
                <li
                  key={code}
                  className="group grid grid-cols-[3.25rem_minmax(0,1fr)] items-center gap-x-5 gap-y-1 sm:grid-cols-[3.25rem_minmax(0,1fr)_auto]"
                >
                  <DateTile date={event.startAt} />
                  <div className="min-w-0">
                    <h3 className="heading text-lg break-words">
                      <Link href={`/registration/${code}`} className="after:absolute after:inset-0">
                        {event.title}
                      </Link>
                    </h3>
                    <p className="text-[0.9375rem] text-muted">
                      {formatWeekday(event.startAt)}, {formatTime(event.startAt)}
                    </p>
                  </div>
                  <span className={`font-semibold max-sm:col-start-2 ${status === "CONFIRMED" ? "text-good" : "text-hot"}`}>
                    {PLACE[status]}
                  </span>
                </li>
              ))}
            </ul>
            {past.length > 0 && (
              <details className="more mt-3">
                <summary className="font-semibold">
                  {past.length} past {past.length === 1 ? "event" : "events"}
                  <Icon name="plus" />
                </summary>
                <ul className="pb-2">
                  {past.map(({ code, event }) => (
                    <li key={code} className="flex flex-wrap justify-between gap-x-6 border-t py-2.5">
                      <span className="font-semibold">{event.title}</span>
                      <span className="text-muted">{formatDate(event.startAt)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
        </div>
        <aside className="panel">
          <h2 className="heading text-xl">Your profile</h2>
          <p className="mt-2 mb-5 text-muted">
            {profile?.isPublic
              ? "It’s public, and students can find it by your name and skills."
              : profile
                ? "It’s saved, but only you can see it until you publish it."
                : "Show your projects, skills and hackathons on a page you can share."}
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Link href="/account/profile" className={profile?.isPublic ? "button-quiet" : "button"}>
              {profile ? "Edit profile" : "Make your profile"}
            </Link>
            {profile?.isPublic && (
              <Link href={`/students/${profile.handle}`} className="button-quiet">
                View it
              </Link>
            )}
          </div>
        </aside>
      </div>
    </Page>
  );
}
