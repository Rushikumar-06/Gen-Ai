import Image from "next/image";
import Link from "next/link";
import type { Event } from "@/generated/prisma/client";
import { REG_STATUSES } from "@/lib/content";
import type { WithCategory } from "@/lib/queries";
import { formatDateTime, formatDay, formatMonth, registrationState } from "@/lib/rules";
import { Tag } from "./ui";

const isLink = (value: string) => /^https?:\/\/\S+$/.test(value);

export function RegistrationBadge({ event, now }: { event: Event; now: Date }) {
  const state = registrationState(event, now);
  const style = {
    OPEN: "bg-mint",
    CLOSED: "bg-pink",
    COMPLETED: "bg-surface text-muted",
  }[state];
  return (
    <span className={`rounded-sm px-2 py-0.5 text-sm font-semibold ${style}`}>
      <span className="sr-only">Registration: </span>
      {REG_STATUSES[state]}
    </span>
  );
}

export function DateBlock({ date, className = "bg-surface" }: { date: Date; className?: string }) {
  return (
    <time
      dateTime={date.toISOString()}
      className={`flex size-20 shrink-0 flex-col items-center justify-center rounded-md leading-none ${className}`}
    >
      <span className="text-3xl font-extrabold">{formatDay(date)}</span>
      <span className="mt-1 font-semibold">{formatMonth(date)}</span>
    </time>
  );
}

export function EventRow({ event, now }: { event: WithCategory<Event>; now: Date }) {
  return (
    <li className="group relative flex gap-5 border-t border-line py-7 sm:gap-8">
      <DateBlock date={event.startAt} className="bg-surface group-hover:bg-sky" />
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Tag category={event.category} />
          {event.regMode !== "NONE" && <RegistrationBadge event={event} now={now} />}
        </div>
        <h2 className="text-2xl leading-snug font-bold">
          <Link
            href={`/events/${event.slug}`}
            className="decoration-2 underline-offset-4 group-hover:underline after:absolute after:inset-0"
          >
            {event.title}
          </Link>
        </h2>
        <p className="line-clamp-2 max-w-2xl text-muted">{event.description}</p>
        <p className="break-words">
          {formatDateTime(event.startAt)}, {isLink(event.venue) ? "online" : event.venue}
        </p>
      </div>
    </li>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="font-bold">{label}</dt>
      <dd className="mt-1 break-words whitespace-pre-line">{children}</dd>
    </div>
  );
}

export function EventView({ event, now }: { event: WithCategory<Event>; now: Date }) {
  const state = registrationState(event, now);
  return (
    <article className="shell grid gap-x-16 gap-y-10 pt-10 sm:pt-16 lg:grid-cols-[1fr_22rem]">
      <div>
        <Tag category={event.category} />
        <h1 className="mt-4 text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-5xl">
          {event.title}
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed break-words whitespace-pre-line">
          {event.description}
        </p>
        {(event.eligibility || event.requirements) && (
          <dl className="mt-10 grid max-w-2xl gap-8 text-lg">
            {event.eligibility && <Detail label="Who can take part">{event.eligibility}</Detail>}
            {event.requirements && (
              <Detail label="What to bring or know">{event.requirements}</Detail>
            )}
          </dl>
        )}
      </div>
      <aside className="flex flex-col gap-6 self-start rounded-md bg-surface p-6 max-lg:order-none">
        <dl className="grid gap-5">
          <Detail label="Starts">
            <time dateTime={event.startAt.toISOString()}>{formatDateTime(event.startAt)}</time>
          </Detail>
          {event.endAt && (
            <Detail label="Ends">
              <time dateTime={event.endAt.toISOString()}>{formatDateTime(event.endAt)}</time>
            </Detail>
          )}
          <Detail label="Where">
            {isLink(event.venue) ? (
              <a className="link" href={event.venue} rel="noopener noreferrer">
                Join online
              </a>
            ) : (
              event.venue
            )}
          </Detail>
          {event.regMode !== "NONE" && (
            <Detail label="Registration">
              <RegistrationBadge event={event} now={now} />
            </Detail>
          )}
        </dl>
        {event.regMode === "NONE" ? null : state === "OPEN" && event.registrationUrl ? (
          <a className="button" href={event.registrationUrl} target="_blank" rel="noopener noreferrer">
            Register
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : (
          <button type="button" className="button" disabled>
            {state === "COMPLETED" ? "This event is over" : "Registration is closed"}
          </button>
        )}
        {event.posterUrl && (
          <Image
            src={event.posterUrl}
            alt={`Poster for ${event.title}`}
            width={640}
            height={800}
            sizes="(min-width: 1024px) 19rem, 85vw"
            className="h-auto w-full rounded-md"
          />
        )}
      </aside>
    </article>
  );
}
