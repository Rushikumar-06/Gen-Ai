import Link from "next/link";
import type { Event } from "@/generated/prisma/client";
import { REG_STATUSES } from "@/lib/content";
import type { WithCategory } from "@/lib/queries";
import {
  daysUntil,
  formatDateTime,
  formatDay,
  formatMonth,
  formatTime,
  formatWeekday,
  isLink,
  isPastEvent,
  registrationState,
} from "@/lib/rules";
import { Cover } from "./cover";
import { Icon, type IconName } from "./icon";
import { Tag } from "./ui";

export function RegistrationBadge({ event, now }: { event: Event; now: Date }) {
  if (event.regMode === "NONE") return null;
  const state = registrationState(event, now);
  const style = state === "OPEN" ? "bg-good-soft text-good" : "bg-sunken text-muted";
  return (
    <span className={`rounded-md px-2 py-0.5 text-[0.9375rem] font-semibold ${style}`}>
      {state === "COMPLETED" ? "Completed" : `Registration ${REG_STATUSES[state].toLowerCase()}`}
    </span>
  );
}

export function when(event: Pick<Event, "startAt" | "endAt">, now: Date) {
  if (isPastEvent(event, now)) return null;
  if (event.startAt <= now) return "Happening now";
  const days = daysUntil(event.startAt, now);
  return days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`;
}

export function DateTile({ date, className = "" }: { date: Date; className?: string }) {
  return (
    <time
      dateTime={date.toISOString()}
      className={`flex shrink-0 flex-col items-center justify-center rounded-lg leading-none ${className}`}
    >
      <span className="text-[0.9375rem] font-semibold">{formatMonth(date)}</span>
      <span className="title mt-1 text-[2.25rem]">{formatDay(date)}</span>
    </time>
  );
}

export const place = (venue: string) => (isLink(venue) ? "Online" : venue);

export function EventList({ events, now }: { events: WithCategory<Event>[]; now: Date }) {
  return (
    <ul>
      {events.map((event, i) => (
        <li
          key={event.id}
          className="group relative grid grid-cols-[4.5rem_1fr] gap-x-5 gap-y-4 border-t py-7 sm:gap-x-7 lg:grid-cols-[5.5rem_1fr_15rem]"
        >
          <DateTile
            date={event.startAt}
            className="h-[4.75rem] bg-sunken transition-colors group-hover:bg-accent group-hover:text-bg lg:h-22"
          />
          <div className="flex min-w-0 flex-col items-start gap-2">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <Tag category={event.category} />
              <RegistrationBadge event={event} now={now} />
            </div>
            <h2 className="title text-[1.625rem] break-words">
              <Link href={`/events/${event.slug}`} className="after:absolute after:inset-0">
                <span className="draw">{event.title}</span>
              </Link>
            </h2>
            <p className="line-clamp-2 max-w-2xl text-muted">{event.description}</p>
            <p className="text-[0.9375rem]">
              {formatDateTime(event.startAt)}, {place(event.venue)}
              {when(event, now) && <span className="font-semibold text-hot">. {when(event, now)}</span>}
            </p>
          </div>
          <Cover
            src={event.posterUrl}
            color={event.category.color}
            icon="calendar"
            morph={event.id}
            eager={i < 2}
            sizes="15rem"
            className="rounded-xl max-lg:hidden"
          />
        </li>
      ))}
    </ul>
  );
}

function Fact({ icon, children }: { icon: IconName; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <Icon name={icon} className="mt-0.5 size-5 text-muted" />
      <div className="min-w-0 break-words">{children}</div>
    </li>
  );
}

export function EventFacts({ event, now }: { event: Event; now: Date }) {
  const sameDay = event.endAt && formatWeekday(event.startAt) === formatWeekday(event.endAt);
  const soon = when(event, now);
  return (
    <ul className="grid gap-4">
      <Fact icon="calendar">
        <p className="font-semibold">
          <time dateTime={event.startAt.toISOString()}>{formatWeekday(event.startAt)}</time>
        </p>
        {soon && <p className="font-semibold text-hot">{soon}</p>}
      </Fact>
      <Fact icon="clock">
        <p>
          {formatTime(event.startAt)}
          {event.endAt && (
            <>
              {" to "}
              <time dateTime={event.endAt.toISOString()}>
                {sameDay ? formatTime(event.endAt) : formatDateTime(event.endAt)}
              </time>
            </>
          )}
          {(!event.endAt || sameDay) && " IST"}
        </p>
      </Fact>
      <Fact icon="pin">
        {isLink(event.venue) ? (
          <a className="link" href={event.venue} rel="noopener noreferrer">
            Join online
          </a>
        ) : (
          <p>{event.venue}</p>
        )}
      </Fact>
    </ul>
  );
}

export function EventView({
  event,
  now,
  children,
}: {
  event: WithCategory<Event>;
  now: Date;
  children?: React.ReactNode;
}) {
  return (
    <article>
      <header className="max-w-[46rem]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Tag category={event.category} />
          <RegistrationBadge event={event} now={now} />
        </div>
        <h1 className="title mt-3 text-[clamp(2.25rem,5vw,3.5rem)] break-words">{event.title}</h1>
      </header>
      <Cover
        src={event.posterUrl}
        color={event.category.color}
        icon="calendar"
        alt={event.posterUrl ? `Poster for ${event.title}` : ""}
        morph={event.id}
        eager
        sizes="(min-width: 1024px) 48rem, 92vw"
        className={`mt-8 rounded-2xl ${event.posterUrl ? "md:aspect-2/1" : "aspect-3/1"}`}
      />
      {children}
      <div className="mt-10 grid max-w-[44rem] gap-8 text-lg leading-relaxed">
        <p className="break-words whitespace-pre-line">{event.description}</p>
        {event.eligibility && (
          <section>
            <h2 className="heading mb-2 text-2xl">Who can take part</h2>
            <p className="break-words whitespace-pre-line">{event.eligibility}</p>
          </section>
        )}
        {event.requirements && (
          <section>
            <h2 className="heading mb-2 text-2xl">What to bring or know</h2>
            <p className="break-words whitespace-pre-line">{event.requirements}</p>
          </section>
        )}
      </div>
    </article>
  );
}
