import Link from "next/link";
import type { FeedEntry } from "@/lib/queries";
import { formatDate } from "@/lib/rules";
import { Byline } from "./article";
import { Cover } from "./cover";
import { Builders, projectColor } from "./project";
import { Tag } from "./ui";
import { UpdateItem } from "./update";

export function Feed({ entries, now }: { entries: FeedEntry[]; now: Date }) {
  const lead = entries.findIndex(({ kind }) => kind !== "updates");
  return (
    <ul>
      {entries.map((entry, i) =>
        entry.kind === "updates" ? (
          <UpdateItem key={entry.item.id} update={entry.item} now={now} />
        ) : (
          <Story key={entry.item.id} entry={entry} lead={i === lead} />
        ),
      )}
    </ul>
  );
}

function Story({ entry, lead }: { entry: Exclude<FeedEntry, { kind: "updates" }>; lead: boolean }) {
  const { kind, item } = entry;
  const path = kind === "articles" ? `/blog/${item.slug}` : `/projects/${item.slug}`;
  const color = kind === "articles" ? item.category.color : projectColor(item.slug);
  return (
    <li
      className={`group relative border-t py-7 ${lead ? "flex flex-col gap-5" : "grid grid-cols-[1fr_6.5rem] gap-x-5 sm:grid-cols-[1fr_13rem] sm:gap-x-7"}`}
    >
      <div className={`flex min-w-0 flex-col items-start gap-2.5 ${lead ? "order-2" : ""}`}>
        {kind === "articles" ? (
          <Byline article={item} />
        ) : (
          <div className="flex flex-wrap items-center gap-x-2.5">
            <Builders names={item.builders} />
            {item.publishedAt && (
              <time dateTime={item.publishedAt.toISOString()} className="text-[0.9375rem] text-muted">
                {formatDate(item.publishedAt)}
              </time>
            )}
          </div>
        )}
        <h3 className={`${lead ? "title text-[clamp(1.75rem,3.4vw,2.5rem)]" : "heading text-[1.375rem]"} break-words`}>
          <Link href={path} className="after:absolute after:inset-0">
            <span className="draw">{item.title}</span>
          </Link>
        </h3>
        <p className={`text-muted ${lead ? "text-lg" : "line-clamp-2 max-sm:hidden"}`}>{item.description}</p>
        {kind === "articles" ? (
          <Tag category={item.category} />
        ) : (
          <span className="text-[0.9375rem] font-semibold">Project</span>
        )}
      </div>
      <Cover
        src={item.coverUrl}
        seed={item.slug}
        color={color}
        morph={item.id}
        eager={lead}
        sizes={lead ? "(min-width: 1024px) 46rem, 92vw" : "13rem"}
        className={lead ? "order-1 md:aspect-2/1" : "max-sm:aspect-square"}
      />
    </li>
  );
}
