import Link from "next/link";
import type { Event } from "@/generated/prisma/client";
import { REG_STATUSES } from "@/lib/content";
import type { WithCategory, WithPhoto } from "@/lib/queries";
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
import { FORWARD, Path, Tag } from "./ui";

export function RegistrationBadge({ event, now }: { event: Event; now: Date }) {
  if (event.regMode === "NONE") return null;
  const state = registrationState(event, now);
  const style = state === "OPEN" ? "bg-good-soft text-good" : "bg-sunken text-muted";
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-[0.9375rem] font-semibold ${style}`}>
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

export function DateTile({ date, small = false }: { date: Date; small?: boolean }) {
  return (
    <time dateTime={date.toISOString()} className="flex shrink-0 flex-col items-start leading-none">
      <span className="text-[0.9375rem] font-semibold text-accent">{formatMonth(date)}</span>
      <span className={`title mt-1 overflow-clip ${small ? "text-4xl" : "text-[clamp(2.75rem,4.5vw,4rem)]"}`}>
        <span className="roll block">{formatDay(date)}</span>
      </span>
    </time>
  );
}

export const place = (venue: string) => (isLink(venue) ? "Online" : venue);

export function EventList({ events, now }: { events: WithPhoto<WithCategory<Event>>[]; now: Date }) {
  return (
    <ul className="rise">
      {events.map((event, i) => {
        const soon = when(event, now);
        return (
          <li
            key={event.id}
            className="card group grid! grid-cols-[3.75rem_minmax(0,1fr)] gap-x-5 gap-y-6 rounded-none border-t py-9 first:border-0 first:pt-0 sm:grid-cols-[6rem_minmax(0,1fr)] sm:gap-x-8 lg:grid-cols-[6rem_minmax(0,1fr)_clamp(16rem,26vw,24rem)]"
          >
            <DateTile date={event.startAt} />
            <div className="flex min-w-0 flex-col items-start gap-2">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <Tag category={event.category} />
                <RegistrationBadge event={event} now={now} />
              </div>
              <h2 className="title text-[clamp(1.5rem,2.4vw,2.125rem)] break-words">
                <Link href={`/events/${event.slug}`} transitionTypes={FORWARD} className="after:absolute after:inset-0">
                  <span className="sweep">{event.title}</span>
                </Link>
              </h2>
              <p className="line-clamp-2 max-w-2xl text-muted">{event.description}</p>
              <ul className="mt-1 grid gap-1.5 text-[0.9375rem]">
                <li className="flex gap-2.5">
                  <Icon name="clock" className="mt-0.5 size-5 text-muted" />
                  <span>
                    {formatWeekday(event.startAt)}, {formatTime(event.startAt)}
                    {soon && <span className="ml-2 font-semibold whitespace-nowrap text-hot">{soon}</span>}
                  </span>
                </li>
                <li className="flex min-w-0 gap-2.5">
                  <Icon name="pin" className="mt-0.5 size-5 text-muted" />
                  <span className="min-w-0 break-words">{place(event.venue)}</span>
                </li>
              </ul>
            </div>
            <Cover
              src={event.photo}
              morph={event.id}
              eager={i < 2}
              sizes="(min-width: 1024px) 26vw, 92vw"
              className="max-lg:order-first max-lg:col-span-2 lg:aspect-3/2"
            />
          </li>
        );
      })}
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
    <ul className="draw-list grid gap-4">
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
  aside,
}: {
  event: WithPhoto<WithCategory<Event>>;
  now: Date;
  children?: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <article>
      <header className="head">
        <span aria-hidden className="mesh" />
        <Path href="/events" label="Events">
          <Tag category={event.category} />
          <RegistrationBadge event={event} now={now} />
        </Path>
        <h1 data-enter="lines" className="title max-w-[24ch] text-[clamp(2.25rem,4.6vw,4.25rem)] break-words">{event.title}</h1>
      </header>
      <div className="columns lg:grid-rows-[auto_1fr]">
          <Cover
            src={event.photo}
            alt={event.posterUrl ? `Poster for ${event.title}` : ""}
            morph={event.id}
            eager
            drift={!event.posterUrl}
            sizes="(min-width: 1024px) 60vw, 92vw"
            className="md:aspect-2/1"
          />
          {aside && <div className="lift lg:sticky lg:top-8 lg:col-start-2 lg:row-span-2 lg:row-start-1">{aside}</div>}
          <div className="grid min-w-0 gap-10">
          <div className="grid max-w-[46rem] gap-9 text-lg leading-relaxed">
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
          {children}
          </div>
      </div>
    </article>
  );
}
