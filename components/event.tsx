import Link from "next/link";
import { ViewTransition } from "react";
import type { Event } from "@/generated/prisma/client";
import { REG_STATUSES } from "@/lib/content";
import type { WithCategory, WithPhoto } from "@/lib/queries";
import { myPlaces } from "@/lib/registration";
import {
  daysUntil,
  formatDateTime,
  formatDay,
  formatMonth,
  formatMonthYear,
  formatTime,
  formatWeekday,
  isLink,
  isPastEvent,
  registrationState,
} from "@/lib/rules";
import { BranchName } from "./branch";
import { Cover } from "./cover";
import { Icon, type IconName } from "./icon";
import { FORWARD, Path, Tag } from "./ui";

export const PLACE = { CONFIRMED: "You have a seat", WAITLISTED: "On the waitlist", CANCELLED: "Cancelled" };

export async function RegistrationBadge({ event, now }: { event: Event; now: Date }) {
  const place = !isPastEvent(event, now) && (await myPlaces()).get(event.id);
  if (!place && event.regMode === "NONE") return null;
  const state = registrationState(event, now);
  const style = place
    ? "bg-accent-soft text-accent"
    : state === "OPEN"
      ? "bg-good-soft text-good"
      : "bg-sunken text-muted";
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-[0.9375rem] font-semibold whitespace-nowrap ${style}`}>
      {place
        ? PLACE[place.status]
        : state === "COMPLETED"
          ? "Completed"
          : `Registration ${REG_STATUSES[state].toLowerCase()}`}
    </span>
  );
}

export function when(event: Pick<Event, "startAt" | "endAt">, now: Date) {
  if (isPastEvent(event, now)) return null;
  if (event.startAt <= now) return "Happening now";
  const days = daysUntil(event.startAt, now);
  return days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`;
}

export function DateTile({ date }: { date: Date }) {
  return (
    <time dateTime={date.toISOString()} className="flex w-13 shrink-0 flex-col items-start leading-none">
      <span className="text-[0.9375rem] font-semibold text-accent">{formatMonth(date)}</span>
      <span className="title mt-1 text-4xl">{formatDay(date)}</span>
    </time>
  );
}

export const place = (venue: string) => (isLink(venue) ? "Online" : venue);

function Soon({ event, now }: { event: Event; now: Date }) {
  const soon = when(event, now);
  if (!soon) return null;
  const live = event.startAt <= now;
  return (
    <span className="inline-flex items-center gap-2 font-semibold whitespace-nowrap text-hot">
      {live && <span aria-hidden className="live" />}
      {soon}
    </span>
  );
}

export function EventRows({
  events,
  now,
  heading: Heading = "h3",
  photos = false,
}: {
  events: WithPhoto<WithCategory<Event>>[];
  now: Date;
  heading?: "h2" | "h3";
  photos?: boolean;
}) {
  return (
    <ul className="rows @container">
      {events.map((event) => (
        <ViewTransition key={event.id} update="row" default="none">
          <li
            className={`group grid grid-cols-[3.25rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 @lg:grid-cols-[4rem_minmax(0,1fr)_auto] @lg:gap-x-6 ${
              photos ? "py-5! @3xl:grid-cols-[4rem_minmax(0,1fr)_auto_11rem]" : ""
            }`}
          >
            <DateTile date={event.startAt} />
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-3.5 gap-y-0.5 text-[0.9375rem]">
                <Tag category={event.category} />
                <BranchName branch={event.branch} />
              </p>
              <Heading className={`heading mt-0.5 break-words ${photos ? "text-xl sm:text-[1.4375rem]" : "text-lg"}`}>
                <Link href={`/events/${event.slug}`} transitionTypes={FORWARD} className="after:absolute after:inset-0">
                  <span className="hop">{event.title}</span>
                </Link>
              </Heading>
              {photos && <p className="mt-1 line-clamp-1 max-w-2xl text-muted">{event.description}</p>}
              <p className="mt-1 flex flex-wrap gap-x-3.5 gap-y-0.5 text-[0.9375rem] text-muted">
                <span>
                  {formatWeekday(event.startAt)}, {formatTime(event.startAt)}
                </span>
                <span className="min-w-0 break-words">{place(event.venue)}</span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.9375rem] @max-lg:col-start-2 @lg:max-w-44 @lg:flex-col @lg:items-end">
              <Soon event={event} now={now} />
              <RegistrationBadge event={event} now={now} />
            </div>
            {photos && (
              <Cover
                src={event.photo}
                morph={event.id}
                sizes="11rem"
                className="aspect-3/2 rounded-xl @max-3xl:hidden"
              />
            )}
          </li>
        </ViewTransition>
      ))}
    </ul>
  );
}

export function EventList({ events, now }: { events: WithPhoto<WithCategory<Event>>[]; now: Date }) {
  return [...Map.groupBy(events, ({ startAt }) => formatMonthYear(startAt))].map(([month, items]) => (
    <section key={month} className="mb-8">
      <ViewTransition update="row" default="none">
        <h2 className="mb-1 w-fit font-semibold text-muted">{month}</h2>
      </ViewTransition>
      <EventRows events={items} now={now} photos />
    </section>
  ));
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
          <BranchName branch={event.branch} link />
          <RegistrationBadge event={event} now={now} />
        </Path>
        <h1 className="title max-w-[24ch] text-[clamp(2rem,3.8vw,3.375rem)] break-words">{event.title}</h1>
      </header>
      <div className="columns lg:grid-rows-[auto_1fr]">
        <Cover
          src={event.photo}
          alt={event.posterUrl ? `Poster for ${event.title}` : ""}
          morph={event.id}
          eager
          sizes="(min-width: 1024px) 60vw, 92vw"
          className="md:aspect-2/1"
        />
        {aside && <div className="lg:sticky lg:top-8 lg:col-start-2 lg:row-span-2 lg:row-start-1">{aside}</div>}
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
