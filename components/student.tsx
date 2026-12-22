import Link from "next/link";
import { ENTRY_KINDS, strandOf, type Entry, type EntryKind } from "@/lib/content";
import type { StudentCard } from "@/lib/queries";
import { Avatar } from "./avatar";
import { BranchName } from "./branch";
import { Icon } from "./icon";
import { FORWARD } from "./ui";

export function StudentGrid({ students, heading: Heading = "h3" }: { students: StudentCard[]; heading?: "h2" | "h3" }) {
  return (
    <ul className="people">
      {students.map(({ handle, headline, skills, person }) => (
        <li
          key={handle}
          className="card group flex-row! items-start gap-4"
          style={{ "--strand": strandOf(person.branch?.color) } as React.CSSProperties}
        >
          <span className="portrait">
            <Avatar name={person.name} color={person.branch?.color} size={56} />
          </span>
          <div className="min-w-0 flex-1">
            <Heading className="heading text-lg break-words">
              <Link href={`/students/${handle}`} transitionTypes={FORWARD} className="after:absolute after:inset-0">
                <span className="hop">{person.name}</span>
              </Link>
            </Heading>
            {person.branch && (
              <p className="text-[0.9375rem] text-muted">
                <BranchName branch={person.branch} />
              </p>
            )}
            {headline && <p className="mt-1 line-clamp-2 break-words">{headline}</p>}
            {skills.length > 0 && (
              <p className="mt-1 truncate text-[0.9375rem] text-muted">{skills.slice(0, 4).join(", ")}</p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Entries({ entries }: { entries: Entry[] }) {
  return (Object.keys(ENTRY_KINDS) as EntryKind[]).map((kind) => {
    const items = entries.filter((entry) => entry.kind === kind);
    if (items.length === 0) return null;
    return (
      <section key={kind}>
        <h2 className="heading text-2xl">{ENTRY_KINDS[kind].many}</h2>
        <ul className="rows">
          {items.map((entry, i) => (
            <li key={i} className="flex flex-wrap items-baseline gap-x-6 gap-y-0.5">
              <h3 className="heading min-w-0 flex-1 basis-60 text-lg break-words">
                {entry.url ? (
                  <a
                    href={entry.url}
                    target="_blank"
                    rel="nofollow ugc noopener noreferrer"
                    className="underline-offset-4 hover:underline"
                  >
                    {entry.title}
                    {"\u00a0"}
                    <Icon name="external" className="inline size-4 align-[-0.1em] text-muted" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : (
                  entry.title
                )}
              </h3>
              {entry.when && <p className="text-[0.9375rem] text-muted">{entry.when}</p>}
              {entry.detail && <p className="basis-full break-words whitespace-pre-line text-muted">{entry.detail}</p>}
            </li>
          ))}
        </ul>
      </section>
    );
  });
}
