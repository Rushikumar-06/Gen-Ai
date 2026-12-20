import type { Update } from "@/generated/prisma/client";
import type { WithCategory } from "@/lib/queries";
import { daysUntil, deadlineState, formatDate, formatDateTime } from "@/lib/rules";
import { Icon } from "./icon";
import { Tag } from "./ui";

export function Countdown({ deadline, now, small = false }: { deadline: Date; now: Date; small?: boolean }) {
  const state = deadlineState(deadline, now);
  const days = daysUntil(deadline, now);
  const tone =
    state === "passed" ? "bg-sunken text-muted" : state === "soon" ? "bg-hot-soft text-hot" : "bg-sunken text-ink";
  const [big, label] =
    state === "passed" ? ["Closed", ""] : days === 0 ? ["Today", ""] : [String(days), days === 1 ? "day left" : "days left"];
  return (
    <span
      className={`flex shrink-0 flex-col items-center justify-center rounded-lg text-center leading-none whitespace-nowrap ${tone} ${small ? "size-16" : "size-full min-h-24 py-3"}`}
    >
      <span className={`title ${label ? (small ? "text-[1.75rem]" : "text-5xl") : small ? "text-base" : "text-xl"}`}>
        {big}
      </span>
      {label && <span className={`mt-1 font-semibold ${small ? "text-xs" : "text-[0.9375rem]"}`}>{label}</span>}
    </span>
  );
}

export function UpdateItem({
  update,
  now,
  heading: Heading = "h3",
  featured = false,
}: {
  update: WithCategory<Update>;
  now: Date;
  heading?: "h2" | "h3";
  featured?: boolean;
}) {
  return (
    <li
      className={`group relative grid gap-x-7 gap-y-4 ${update.deadline ? "grid-cols-[1fr_4rem] sm:grid-cols-[1fr_9rem]" : ""} ${featured ? "panel" : "border-t py-7"}`}
    >
      <div className="flex min-w-0 flex-col items-start gap-2">
        <Tag category={update.category} />
        <Heading className="heading text-[1.375rem] break-words">
          <a
            href={update.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="after:absolute after:inset-0"
          >
            <span className="draw">{update.title}</span>{" "}
            <Icon name="external" className="inline size-[0.85em] text-muted" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </Heading>
        <p className="max-w-2xl text-muted">{update.description}</p>
        <p className="text-[0.9375rem] text-muted">
          From <span className="font-semibold text-ink">{update.source}</span>
          {update.deadline ? (
            <>
              , {deadlineState(update.deadline, now) === "passed" ? "closed" : "closes"}{" "}
              <time dateTime={update.deadline.toISOString()}>{formatDateTime(update.deadline)}</time>
            </>
          ) : (
            update.publishedAt && (
              <>
                , posted <time dateTime={update.publishedAt.toISOString()}>{formatDate(update.publishedAt)}</time>
              </>
            )
          )}
        </p>
      </div>
      {update.deadline && (
        <div>
          <span className="sm:hidden">
            <Countdown deadline={update.deadline} now={now} small />
          </span>
          <span className="hidden h-24 sm:block">
            <Countdown deadline={update.deadline} now={now} />
          </span>
        </div>
      )}
    </li>
  );
}
