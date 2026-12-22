import Link from "next/link";
import { ViewTransition } from "react";
import { isStaff, type Role } from "@/lib/access";
import { subjectOf, type Author, type Post, type ThreadDetail, type ThreadRow } from "@/lib/discussions";
import { FORMER } from "@/lib/queries";
import { ago, formatDate, formatTime, formatWeekday } from "@/lib/rules";
import { Avatar } from "./avatar";
import { BranchName } from "./branch";
import { Icon } from "./icon";
import { FORWARD } from "./ui";

export const nameOf = (author: Author) => author?.name ?? FORMER;

const profileOf = (author: Author) =>
  author && !author.suspendedAt && author.profile?.isPublic ? `/students/${author.profile.handle}` : null;

export const Replies = ({ count }: { count: number }) => (
  <span className="flex items-center gap-1.5 font-semibold whitespace-nowrap">
    <Icon name="chat" className="size-5 text-muted" />
    {count}
    <span className="sr-only"> {count === 1 ? "reply" : "replies"}</span>
  </span>
);

export function PostHead({ post, now, children }: { post: Post; now: Date; children?: React.ReactNode }) {
  const { author, branch, createdAt } = post;
  const name = nameOf(author);
  const profile = profileOf(author);
  return (
    <div className="flex items-start gap-3">
      <Avatar name={name} color={branch?.color} size={40} />
      <div className="min-w-0 flex-1 text-[0.9375rem] leading-6">
        <p className="flex flex-wrap items-center gap-x-2.5">
          {profile ? (
            <Link href={profile} className="font-semibold underline-offset-4 hover:underline">
              {name}
            </Link>
          ) : (
            <span className="font-semibold">{name}</span>
          )}
          {author && isStaff({ role: author.role as Role }) && (
            <span className="rounded-full bg-accent-soft px-2 text-sm font-semibold text-accent">Team</span>
          )}
        </p>
        <p className="flex flex-wrap items-center gap-x-3 text-muted">
          {branch && <BranchName branch={branch} link />}
          <time dateTime={createdAt.toISOString()}>{ago(createdAt, now)}</time>
        </p>
      </div>
      {children}
    </div>
  );
}

export function ThreadRows({
  threads,
  now,
  heading: Heading = "h3",
  subjects = true,
}: {
  threads: ThreadRow[];
  now: Date;
  heading?: "h2" | "h3";
  subjects?: boolean;
}) {
  return (
    <ul className="rows">
      {threads.map((thread) => {
        const subject = subjects && subjectOf(thread);
        const { replies } = thread._count;
        return (
          <ViewTransition key={thread.id} update="row" default="none">
            <li className="group flex items-start gap-4">
              <Avatar name={nameOf(thread.author)} color={thread.branch?.color} size={40} />
              <div className="min-w-0 flex-1">
                <Heading className="heading text-lg break-words">
                  <Link
                    href={`/discussions/${thread.id}`}
                    transitionTypes={FORWARD}
                    className="after:absolute after:inset-0"
                  >
                    <span className="hop">{thread.title}</span>
                  </Link>
                </Heading>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[0.9375rem] text-muted">
                  <span className="text-ink">{nameOf(thread.author)}</span>
                  {thread.branch && <BranchName branch={thread.branch} />}
                  <span>
                    {replies > 0 ? "Last reply " : "Started "}
                    <time dateTime={thread.lastPostAt.toISOString()}>{ago(thread.lastPostAt, now)}</time>
                  </span>
                </p>
                {subject && <p className="mt-0.5 truncate text-[0.9375rem] text-muted">About {subject.title}</p>}
              </div>
              <div className="flex items-center gap-3 pt-0.5">
                {thread.lockedAt && (
                  <span className="text-muted">
                    <Icon name="lock" className="size-5" />
                    <span className="sr-only">Closed to new replies</span>
                  </span>
                )}
                <Replies count={replies} />
              </div>
            </li>
          </ViewTransition>
        );
      })}
    </ul>
  );
}

export function Talk({
  about,
  threads,
  total,
  now,
  className = "",
}: {
  about: string;
  threads: ThreadRow[];
  total: number;
  now: Date;
  className?: string;
}) {
  return (
    <section aria-label="Discussion" className={className}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h2 className="heading text-2xl">Discussion</h2>
        <Link href={`/discussions/new?about=${about}`} className="button-quiet">
          <Icon name="plus" className="size-4" />
          Start a discussion
        </Link>
      </div>
      {threads.length > 0 ? (
        <ThreadRows threads={threads} now={now} subjects={false} />
      ) : (
        <p className="text-muted">Nobody has asked anything yet. Yours can be the first.</p>
      )}
      {total > threads.length && (
        <Link href={`/discussions?on=${about}`} className="link mt-3 inline-flex min-h-11 items-center">
          See all {total} discussions
        </Link>
      )}
    </section>
  );
}

export function Subject({ thread, others, now }: { thread: ThreadDetail; others: ThreadRow[]; now: Date }) {
  const subject = subjectOf(thread);
  if (!subject) return null;
  const { event, update, article } = thread;
  return (
    <aside className="grid gap-8 lg:sticky lg:top-8">
      <div className="panel">
        <p className="text-[0.9375rem] text-muted">{event ? "About the event" : update ? "About the update" : "About the article"}</p>
        <h2 className="heading mt-1 text-xl break-words">{subject.title}</h2>
        <p className="mt-2 text-muted">
          {event && (
            <>
              {formatWeekday(event.startAt)}, {formatTime(event.startAt)}
            </>
          )}
          {update?.deadline && `Closes ${formatDate(update.deadline)}, ${formatTime(update.deadline)}`}
          {article && `By ${article.author}`}
        </p>
        <Link href={subject.href} className="button-quiet mt-4 w-full">
          {event ? "See the event" : update ? "See the update" : "Read the article"}
        </Link>
      </div>
      {others.length > 0 && (
        <section className="max-lg:hidden">
          <h2 className="heading mb-1 text-lg">Also asked</h2>
          <ul>
            {others.map(({ id, title, lastPostAt }) => (
              <li key={id} className="border-t py-2.5 first:border-0">
                <Link href={`/discussions/${id}`} className="font-semibold underline-offset-4 hover:underline">
                  {title}
                </Link>
                <p className="text-[0.9375rem] text-muted">{ago(lastPostAt, now)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </aside>
  );
}

export function JoinIn({ next, text }: { next: string; text: string }) {
  const query = `?next=${encodeURIComponent(next)}`;
  return (
    <div className="panel flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
      <p className="text-lg">{text}</p>
      <p className="flex flex-wrap gap-3">
        <Link className="button" href={`/sign-up${query}`}>
          Join your branch
        </Link>
        <Link className="button-quiet" href={`/sign-in${query}`}>
          Sign in
        </Link>
      </p>
    </div>
  );
}
