import Link from "next/link";
import type { Event, Member } from "@/generated/prisma/client";
import type { WithCategory, WithPhoto } from "@/lib/queries";
import { formatTime, formatWeekday, registrationState } from "@/lib/rules";
import { Avatar } from "./avatar";
import { Cover } from "./cover";
import { place, when } from "./event";
import { Icon } from "./icon";
import { FORWARD } from "./ui";

export function NextEvent({ event, now }: { event: WithPhoto<WithCategory<Event>>; now: Date }) {
  const open = event.regMode !== "NONE" && registrationState(event, now) === "OPEN";
  return (
    <article className="floating group">
      <Cover
        src={event.photo}
        morph={event.id}
        eager
        sizes="(min-width: 1024px) 27rem, 92vw"
        className="aspect-2/1 rounded-b-none"
      />
      <div className="p-5 sm:p-6">
        <p className="text-[0.9375rem] font-semibold">
          <span className="text-accent">{event.category.name}</span>
          <span className="ml-3 text-hot">{when(event, now)}</span>
        </p>
        <h2 className="heading mt-1.5 text-[1.4375rem] break-words">
          <Link href={`/events/${event.slug}`} transitionTypes={FORWARD} className="after:absolute after:inset-0">
            <span className="sweep">{event.title}</span>
          </Link>
        </h2>
        <ul className="mt-3.5 grid gap-2 text-[0.9375rem] text-muted">
          <li className="flex gap-2.5">
            <Icon name="clock" className="size-5" />
            {formatWeekday(event.startAt)}, {formatTime(event.startAt)}
          </li>
          <li className="flex min-w-0 gap-2.5">
            <Icon name="pin" className="size-5" />
            <span className="min-w-0 break-words">{place(event.venue)}</span>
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

export function HomeSection({
  title,
  href,
  mesh = false,
  children,
}: {
  title: string;
  href: string;
  mesh?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="section">
      {mesh && <span aria-hidden className="mesh" />}
      <div className="mb-8 flex items-center justify-between gap-4">
        <h2 className="title text-[clamp(1.75rem,3vw,2.5rem)]">{title}</h2>
        <Link
          href={href}
          className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 font-semibold text-accent"
        >
          See all
          <span className="sr-only"> in {title}</span>
          <Icon name="next" className="size-4 transition-transform duration-300 group-hover:translate-x-1.5" />
        </Link>
      </div>
      {children}
    </section>
  );
}

export function TeamRow({ members }: { members: Member[] }) {
  return (
    <ul className="rise grid gap-x-8 gap-y-7 min-[28rem]:grid-cols-[repeat(auto-fit,minmax(13rem,1fr))]">
      {members.map((member) => (
        <li key={member.id} className="flex min-w-0 items-center gap-4">
          <Avatar name={member.name} src={member.photoUrl} size={60} />
          <div className="min-w-0">
            <p className="heading break-words">{member.name}</p>
            <p className="text-[0.9375rem] break-words text-muted">{member.role}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
