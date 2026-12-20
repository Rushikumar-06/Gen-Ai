import Link from "next/link";
import type { Event, Member, Update } from "@/generated/prisma/client";
import type { WithCategory } from "@/lib/queries";
import { formatDate, formatTime, formatWeekday, registrationState } from "@/lib/rules";
import { Avatar } from "./avatar";
import { Cover } from "./cover";
import { DateTile, place, when } from "./event";
import { Icon } from "./icon";
import { Countdown } from "./update";

export function NextEvent({ event, now }: { event: WithCategory<Event>; now: Date }) {
  const open = event.regMode !== "NONE" && registrationState(event, now) === "OPEN";
  return (
    <article className="card group text-ink">
      <div className="relative">
        <Cover
          src={event.posterUrl}
          color={event.category.color}
          icon="calendar"
          label={event.category.name}
          morph={event.id}
          eager
          sizes="(min-width: 1024px) 32rem, 92vw"
          className="aspect-5/2 md:max-lg:aspect-4/1"
        />
        <DateTile date={event.startAt} className="absolute right-4 -bottom-6 size-20 bg-surface shadow-(--lift)" />
      </div>
      <div className="p-5 pt-4 sm:p-6 sm:pt-5">
        <p className="pr-24 font-semibold text-hot">{when(event, now)}</p>
        <h2 className="heading mt-2 text-2xl break-words">
          <Link href={`/events/${event.slug}`} className="after:absolute after:inset-0">
            <span className="draw">{event.title}</span>
          </Link>
        </h2>
        <ul className="mt-3 grid gap-1.5 text-muted">
          <li className="flex gap-2.5">
            <Icon name="clock" className="mt-0.5 size-5" />
            {formatWeekday(event.startAt)}, {formatTime(event.startAt)}
          </li>
          <li className="flex min-w-0 gap-2.5 break-words">
            <Icon name="pin" className="mt-0.5 size-5" />
            {place(event.venue)}
          </li>
        </ul>
        <span
          aria-hidden
          className="mt-5 flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 font-semibold text-white transition-colors group-hover:bg-(--primary-hover)"
        >
          {open ? "Register" : "See details"}
        </span>
      </div>
    </article>
  );
}

export function HomeRow({ title, href, children }: { title: string; href: string; children: React.ReactNode }) {
  return (
    <section className="mt-12 md:mt-14">
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="title text-[clamp(1.5rem,3vw,1.875rem)]">{title}</h2>
        <Link
          href={href}
          className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 font-semibold text-accent underline-offset-4 hover:underline"
        >
          See all
          <span className="sr-only"> in {title}</span>
          <Icon name="next" className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
      {children}
    </section>
  );
}

export function DeadlineCards({ updates, now }: { updates: Update[]; now: Date }) {
  return (
    <div className="cards-box">
      <ul className="cards cards-row rise">
        {updates.map((update) => (
          <li key={update.id} className="card group flex-row! items-center gap-4 p-4">
            {update.deadline && <Countdown deadline={update.deadline} now={now} small />}
            <div className="min-w-0 flex-1">
              <h3 className="heading line-clamp-2 break-words">
                <a href={update.externalUrl} target="_blank" rel="noopener noreferrer" className="after:absolute after:inset-0">
                  <span className="draw">{update.title}</span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </h3>
              {update.deadline && (
                <p className="mt-1 text-[0.9375rem] text-muted">
                  Closes{" "}
                  <time dateTime={update.deadline.toISOString()}>
                    {formatDate(update.deadline)}, {formatTime(update.deadline)}
                  </time>
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TeamRow({ members }: { members: Member[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-6 rounded-2xl border bg-surface p-6 sm:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
      {members.map((member) => (
        <li key={member.id} className="flex flex-col items-center text-center">
          <Avatar name={member.name} src={member.photoUrl} size={80} />
          <span className="mt-3 max-w-full leading-snug font-semibold break-words">{member.name}</span>
          <span className="max-w-full text-[0.9375rem] break-words text-muted">{member.role}</span>
        </li>
      ))}
    </ul>
  );
}
