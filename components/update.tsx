import type { Update } from "@/generated/prisma/client";
import type { WithCategory } from "@/lib/queries";
import { daysUntil, deadlineState, formatDate, formatTime } from "@/lib/rules";
import { Icon } from "./icon";
import { Tag } from "./ui";

export function DaysLeft({ deadline, now }: { deadline: Date; now: Date }) {
  const state = deadlineState(deadline, now);
  const days = daysUntil(deadline, now);
  const tone =
    state === "passed" ? "bg-sunken text-muted" : state === "soon" ? "bg-hot-soft text-hot" : "bg-sunken text-ink";
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-[0.9375rem] leading-5 font-semibold whitespace-nowrap ${tone}`}>
      {state === "passed" ? "Closed" : days === 0 ? "Closes today" : days === 1 ? "1 day left" : `${days} days left`}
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
    <ul className="list">
      {updates.map((update) => (
        <li
          key={update.id}
          className="group grid items-center gap-x-8 gap-y-2.5 sm:px-7! xl:grid-cols-[minmax(0,1fr)_14.5rem_8rem_1.25rem]"
        >
          <div className="min-w-0 max-xl:pr-9">
            {full && <Tag category={update.category} />}
            <Heading className="heading text-lg break-words">
              <a
                href={update.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="after:absolute after:inset-0"
              >
                <span className="sweep">{update.title}</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </Heading>
            {full && <p className="mt-1 max-w-3xl text-muted">{update.description}</p>}
            <p className={`text-[0.9375rem] text-muted ${full ? "mt-1.5" : ""}`}>From {update.source}</p>
          </div>
          <p className="text-[0.9375rem] text-muted">
            {update.deadline ? (
              <>
                {deadlineState(update.deadline, now) === "passed" ? "Closed" : "Closes"}{" "}
                <time dateTime={update.deadline.toISOString()}>
                  {formatDate(update.deadline)}, {formatTime(update.deadline)}
                </time>
              </>
            ) : (
              update.publishedAt && (
                <>
                  Posted <time dateTime={update.publishedAt.toISOString()}>{formatDate(update.publishedAt)}</time>
                </>
              )
            )}
          </p>
          <div className="empty:hidden xl:empty:block">
            {update.deadline && <DaysLeft deadline={update.deadline} now={now} />}
          </div>
          <Icon
            name="external"
            className="size-5 text-muted transition-colors group-hover:text-accent max-xl:absolute max-xl:top-5 max-xl:right-5"
          />
        </li>
      ))}
    </ul>
  );
}
