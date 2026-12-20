import Link from "next/link";
import type { Event, Member, Update } from "@/generated/prisma/client";
import { colorOf } from "@/lib/content";
import type { WithCategory } from "@/lib/queries";
import { formatDateTime, formatTime, formatWeekday, registrationState } from "@/lib/rules";
import { Avatar } from "./avatar";
import { Cover } from "./cover";
import { DateTile, place, when } from "./event";
import { Countdown } from "./update";

export function NextEvent({ event, now }: { event: WithCategory<Event>; now: Date }) {
  const open = event.regMode !== "NONE" && registrationState(event, now) === "OPEN";
  return (
    <div className="group relative">
      <div className="relative">
        <Cover src={event.posterUrl} seed={event.slug} color={event.category.color} sizes="20rem" />
        <DateTile date={event.startAt} className="absolute bottom-3 left-3 size-20 bg-bg" />
      </div>
      <p className="mt-4 text-[0.9375rem] font-semibold text-hot">{when(event, now)}</p>
      <h3 className="heading mt-1 text-[1.375rem]">
        <Link href={`/events/${event.slug}`} className="after:absolute after:inset-0">
          <span className="draw">{event.title}</span>
        </Link>
      </h3>
      <p className="mt-2 text-muted">
        {formatWeekday(event.startAt)}, {formatTime(event.startAt)}
        <br />
        {place(event.venue)}
      </p>
      <span aria-hidden className="button mt-4 w-full group-hover:bg-accent">
        {open ? "Register" : "See details"}
      </span>
    </div>
  );
}

export function DeadlineList({ updates, now }: { updates: Update[]; now: Date }) {
  return (
    <ul className="grid gap-4">
      {updates.map((update) => (
        <li key={update.id} className="group relative flex items-center gap-4">
          {update.deadline && <Countdown deadline={update.deadline} now={now} small />}
          <div className="min-w-0">
            <h3 className="leading-snug font-semibold break-words">
              <a
                href={update.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline-offset-4 group-hover:underline after:absolute after:inset-0"
              >
                {update.title}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </h3>
            {update.deadline && (
              <time dateTime={update.deadline.toISOString()} className="text-[0.9375rem] text-muted">
                {formatDateTime(update.deadline)}
              </time>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function TopicList({ topics }: { topics: { slug: string; name: string; color: string; count: number }[] }) {
  return (
    <ul className="-mx-2">
      {topics.map((topic) => (
        <li key={topic.slug}>
          <Link
            href={`/blog?category=${topic.slug}`}
            className="flex min-h-11 items-center gap-3 rounded-lg px-2 font-semibold transition-colors hover:bg-sunken"
          >
            <span aria-hidden className="size-4 rounded" style={{ background: colorOf(topic.color).ground }} />
            {topic.name}
            <span className="ml-auto font-normal text-muted">
              {topic.count}
              <span className="sr-only"> {topic.count === 1 ? "article" : "articles"}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function TeamList({ members }: { members: Member[] }) {
  return (
    <>
      <ul className="grid gap-3">
        {members.map((member) => (
          <li key={member.id} className="flex items-center gap-3">
            <Avatar name={member.name} src={member.photoUrl} size={44} />
            <span className="min-w-0 leading-snug">
              <span className="block truncate font-semibold">{member.name}</span>
              <span className="block truncate text-[0.9375rem] text-muted">{member.role}</span>
            </span>
          </li>
        ))}
      </ul>
      <Link href="/about" className="link mt-4 inline-flex min-h-11 items-center">
        Meet the team
      </Link>
    </>
  );
}
