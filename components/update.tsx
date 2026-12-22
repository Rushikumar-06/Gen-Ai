import Link from "next/link";
import { ViewTransition } from "react";
import type { Update } from "@/generated/prisma/client";
import type { WithCategory } from "@/lib/queries";
import { daysUntil, deadlineState, formatDate, formatTime } from "@/lib/rules";
import { BranchName } from "./branch";
import { Icon } from "./icon";
import { FORWARD, Path, Tag } from "./ui";

export function DaysLeft({ deadline, now }: { deadline: Date; now: Date }) {
  const state = deadlineState(deadline, now);
  const days = daysUntil(deadline, now);
  const tone =
    state === "passed" ? "bg-sunken text-muted" : state === "soon" ? "bg-hot-soft text-hot" : "bg-sunken text-ink";
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[0.9375rem] font-semibold whitespace-nowrap ${tone}`}>
      {state === "passed" ? "Closed" : days === 0 ? "Closes today" : days === 1 ? "1 day left" : `${days} days left`}
    </span>
  );
}

function When({ update, now }: { update: Update; now: Date }) {
  if (update.deadline)
    return (
      <span>
        {deadlineState(update.deadline, now) === "passed" ? "Closed" : "Closes"}{" "}
        <time dateTime={update.deadline.toISOString()}>
          {formatDate(update.deadline)}, {formatTime(update.deadline)}
        </time>
      </span>
    );
  if (!update.publishedAt) return null;
  return (
    <span>
      Posted <time dateTime={update.publishedAt.toISOString()}>{formatDate(update.publishedAt)}</time>
    </span>
  );
}

export function UpdateList({
  updates,
  now,
  heading: Heading = "h3",
  full = false,
}: {
  updates: WithCategory<Update>[];
  now: Date;
  heading?: "h2" | "h3";
  full?: boolean;
}) {
  return (
    <ul className="rows">
      {updates.map((update) => (
        <ViewTransition key={update.id} update="row" default="none">
          <li className="group flex items-center gap-x-6">
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-3.5 text-[0.9375rem]">
                {full && <Tag category={update.category} />}
                <BranchName branch={update.branch} />
              </p>
              <Heading className="heading mt-0.5 text-lg break-words">
                <Link href={`/updates/${update.id}`} transitionTypes={FORWARD} className="after:absolute after:inset-0">
                  <span className="hop">{update.title}</span>
                </Link>
              </Heading>
              {full && <p className="mt-0.5 line-clamp-2 max-w-3xl">{update.description}</p>}
              <p className="mt-1 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[0.9375rem] text-muted">
                {update.source && <span>From {update.source}</span>}
                <When update={update} now={now} />
                {update.deadline && (
                  <span className="sm:hidden">
                    <DaysLeft deadline={update.deadline} now={now} />
                  </span>
                )}
              </p>
            </div>
            {update.deadline && (
              <span className="max-sm:hidden">
                <DaysLeft deadline={update.deadline} now={now} />
              </span>
            )}
            {update.externalUrl && (
              <a
                href={update.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="icon-button relative z-1 -mr-3 text-muted hover:text-ink"
              >
                <Icon name="external" />
                <span className="sr-only">
                  Open {update.title} on {update.source ?? "its site"} (opens in a new tab)
                </span>
              </a>
            )}
          </li>
        </ViewTransition>
      ))}
    </ul>
  );
}

export function UpdateView({
  update,
  now,
  children,
}: {
  update: WithCategory<Update>;
  now: Date;
  children?: React.ReactNode;
}) {
  return (
    <article>
      <header className="head">
        <span aria-hidden className="mesh" />
        <Path href="/updates" label="Updates">
          <Tag category={update.category} />
          <BranchName branch={update.branch} link />
        </Path>
        <h1 className="title max-w-[26ch] text-[clamp(2rem,3.8vw,3.375rem)] break-words">{update.title}</h1>
      </header>
      <div className="columns">
        <div className="column">
          <p className="max-w-[46rem] text-lg leading-relaxed break-words whitespace-pre-line max-lg:order-first">
            {update.description}
          </p>
          {children}
        </div>
        <aside className="panel grid gap-5 max-lg:order-first">
          <p className="grid justify-items-start gap-2">
            {update.source && <span className="font-semibold">From {update.source}</span>}
            <span className="text-muted">
              <When update={update} now={now} />
            </span>
            {update.deadline && <DaysLeft deadline={update.deadline} now={now} />}
          </p>
          {update.externalUrl && (
            <a className="button w-full" href={update.externalUrl} target="_blank" rel="noopener noreferrer">
              Open the link
              <Icon name="external" className="size-4" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </aside>
      </div>
    </article>
  );
}
