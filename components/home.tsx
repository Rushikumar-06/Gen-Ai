import Form from "next/form";
import Link from "next/link";
import type { Event, Member } from "@/generated/prisma/client";
import type { Person } from "@/lib/person";
import type { WithBranch, WithCategory, WithPhoto } from "@/lib/queries";
import { formatTime, formatWeekday, greeting, registrationState } from "@/lib/rules";
import { Avatar } from "./avatar";
import { BranchName, Current } from "./branch";
import { byCollege } from "./branch-options";
import { Cover } from "./cover";
import { place, when } from "./event";
import { Icon, type IconName } from "./icon";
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
        <p className="flex flex-wrap gap-x-3 text-[0.9375rem]">
          <span className="font-semibold text-hot">{when(event, now)}</span>
          <BranchName branch={event.branch} />
        </p>
        <h2 className="heading mt-1.5 text-[1.4375rem] break-words">
          <Link href={`/events/${event.slug}`} transitionTypes={FORWARD} className="after:absolute after:inset-0">
            <span className="hop">{event.title}</span>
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

const SeeAll = ({ href, title }: { href: string; title: string }) => (
  <Link href={href} className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 font-semibold text-accent">
    See all
    <span className="sr-only"> in {title}</span>
    <Icon name="next" className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
  </Link>
);

export function HomeSection({
  title,
  href,
  children,
}: {
  title: string;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <section className="section">
      <div className="mb-7 flex items-center justify-between gap-4">
        <h2 className="title text-[clamp(1.625rem,2.8vw,2.375rem)]">{title}</h2>
        <SeeAll href={href} title={title} />
      </div>
      {children}
    </section>
  );
}

export function BranchSection({
  title,
  href,
  children,
}: {
  title: string;
  href: string | null;
  children: React.ReactNode;
}) {
  return (
    <section className="section md:py-10!">
      <div className="mb-4 flex min-h-11 items-center justify-between gap-4">
        <h2 className="title text-[clamp(1.5rem,2.4vw,2rem)]">{title}</h2>
        {href && <SeeAll href={href} title={title} />}
      </div>
      {children}
    </section>
  );
}

export function TeamRow({ members }: { members: WithBranch<Member>[] }) {
  return (
    <ul className="people">
      {members.map((member) => (
        <li key={member.id} className="flex min-w-0 items-center gap-4">
          <Avatar name={member.name} src={member.photoUrl} color={member.branch?.color} size={56} />
          <div className="min-w-0">
            <p className="heading break-words">{member.name}</p>
            <p className="text-[0.9375rem] break-words text-muted">{member.role}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

const QUICK: { href: string; label: string; icon: IconName }[] = [
  { href: "/discussions/new", label: "Start a discussion", icon: "chat" },
  { href: "/submit/article", label: "Write an article", icon: "article" },
  { href: "/submit/opportunity", label: "Share an opportunity", icon: "update" },
];

export function Welcome({
  person,
  now,
  changes,
}: {
  person: Person;
  now: Date;
  changes: { kind: string; id: string; title: string }[];
}) {
  const { branch, profile, name } = person;
  return (
    <header className="head md:py-10!">
      {branch && <Current color={branch.color} className="max-md:hidden" />}
      <h1 className="title text-[clamp(2rem,4vw,3.375rem)] break-words">
        {greeting(now)}, {name.split(" ")[0]}
      </h1>
      {branch && (
        <p className="mt-2 text-lg text-muted">
          <BranchName branch={branch} link />
          <span className="ml-3">{branch.college}</span>
        </p>
      )}
      {changes.length > 0 && (
        <Link
          href={changes.length === 1 ? `/submit/${changes[0].kind}/${changes[0].id}` : "/account"}
          className="group mt-6 flex max-w-[46rem] items-center gap-3 rounded-xl bg-hot-soft px-4 py-3 text-hot"
        >
          <Icon name="review" />
          <span className="min-w-0 flex-1 font-semibold break-words">
            {changes.length === 1
              ? `The staff asked for changes to “${changes[0].title}”`
              : `The staff asked for changes to ${changes.length} of your submissions`}
          </span>
          <Icon name="next" className="size-5 transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      )}
      <ul className="quick">
        {QUICK.map(({ href, label, icon }) => (
          <li key={href}>
            <Link href={href} className="button-quiet">
              <Icon name={icon} />
              {label}
            </Link>
          </li>
        ))}
        {!profile?.isPublic && (
          <li>
            <Link href="/account/profile" className="button-quiet">
              <Icon name="person" />
              {profile ? "Publish your profile" : "Make your profile"}
            </Link>
          </li>
        )}
      </ul>
    </header>
  );
}

export function BranchFinder({
  clubName,
  branches,
}: {
  clubName: string;
  branches: { slug: string; name: string; college: string }[];
}) {
  return (
    <section className="section isolate pb-[clamp(11rem,18vw,18rem)]!">
      <div aria-hidden className="wave" />
      <h2 className="title max-w-[16ch] text-[clamp(2.25rem,5vw,4.25rem)]">Find your branch and join in.</h2>
      <p className="mt-4 max-w-xl text-lg text-muted">
        Write articles, start discussions and show what you’ve built. Everything on {clubName} stays open to read without
        an account.
      </p>
      <Form action="/sign-up" className="mt-7 flex max-w-xl flex-wrap gap-3">
        <label htmlFor="find-branch" className="sr-only">
          Your branch
        </label>
        <select id="find-branch" name="branch" defaultValue="" required className="input min-w-0 flex-1 basis-60">
          <option value="" disabled>
            Choose your branch
          </option>
          {byCollege(branches).map(([college, items]) => (
            <optgroup key={college} label={college}>
              {items.map(({ slug, name }) => (
                <option key={slug} value={slug}>
                  {name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <button className="button max-sm:w-full">Join</button>
      </Form>
    </section>
  );
}
