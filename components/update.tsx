import type { Update } from "@/generated/prisma/client";
import { UPDATE_CATEGORIES } from "@/lib/content";
import { deadlineState, formatDate, formatDateTime } from "@/lib/rules";
import { Tag } from "./ui";

export function Deadline({ deadline, now }: { deadline: Date | null; now: Date }) {
  const state = deadlineState(deadline, now);
  if (!deadline || !state) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {state === "soon" && (
        <span className="rounded-sm bg-ink px-2 py-0.5 text-sm font-semibold text-white">
          Closing soon
        </span>
      )}
      <span className={state === "passed" ? "text-muted" : "font-semibold"}>
        {state === "passed" ? "Closed " : "Apply by "}
        <time dateTime={deadline.toISOString()}>{formatDateTime(deadline)}</time>
      </span>
    </p>
  );
}

export function UpdateItem({
  update,
  now,
  featured = false,
}: {
  update: Update;
  now: Date;
  featured?: boolean;
}) {
  return (
    <li
      className={
        featured
          ? "flex flex-col gap-3 rounded-md bg-yellow p-6"
          : "grid gap-3 border-t border-line py-7 md:grid-cols-[11rem_1fr] md:gap-8"
      }
    >
      <div>
        <Tag
          id={featured ? "" : update.category}
          label={UPDATE_CATEGORIES[update.category as keyof typeof UPDATE_CATEGORIES] ?? update.category}
        />
      </div>
      <div className="flex max-w-3xl flex-col gap-2">
        <h3 className="text-xl leading-snug font-bold">
          <a
            href={update.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-2 underline-offset-4 hover:bg-white"
          >
            {update.title}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </h3>
        <p className={featured ? "" : "text-muted"}>{update.description}</p>
        <Deadline deadline={update.deadline} now={now} />
        <p className={featured ? "" : "text-muted"}>
          From {update.source}
          {update.publishedAt && (
            <>
              {", posted "}
              <time dateTime={update.publishedAt.toISOString()}>{formatDate(update.publishedAt)}</time>
            </>
          )}
        </p>
      </div>
    </li>
  );
}
