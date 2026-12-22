import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { Avatar } from "@/components/avatar";
import { JoinIn, PostHead, Subject } from "@/components/discussion";
import { PostMenu, ReplyForm } from "@/components/discussion-forms";
import { Icon } from "@/components/icon";
import { PostText } from "@/components/markdown";
import { Toasts } from "@/components/toasts";
import { Page, pageNumber, Pagination, Path } from "@/components/ui";
import { getThread, hostOf, listReplies, mayModerate, REPLIES_PER_PAGE, siblings } from "@/lib/discussions";
import { getPerson } from "@/lib/person";
import { prisma } from "@/lib/prisma";

async function findThread(id: string) {
  const [thread, person] = await Promise.all([getThread(id), getPerson()]);
  if (!thread) return null;
  const moderator = mayModerate(person, thread.branchId, hostOf(thread));
  return thread.hiddenAt && !moderator ? null : { thread, person, moderator };
}

export async function generateMetadata({ params }: PageProps<"/discussions/[id]">): Promise<Metadata> {
  const found = await findThread((await params).id);
  if (!found) return { title: "Page not found" };
  const { title, body, id, hiddenAt } = found.thread;
  return {
    title,
    description: body.replace(/[#*_`>[\]]/g, "").replace(/\s+/g, " ").slice(0, 160),
    alternates: { canonical: `/discussions/${id}` },
    ...(hiddenAt && { robots: { index: false } }),
  };
}

export default async function DiscussionPage({ params, searchParams }: PageProps<"/discussions/[id]">) {
  const found = await findThread((await params).id);
  if (!found) notFound();
  const { thread, person, moderator } = found;
  const page = pageNumber((await searchParams).page);
  const [replies, total, others] = await Promise.all([
    listReplies(thread.id, page),
    prisma.reply.count({ where: { threadId: thread.id } }),
    siblings(thread),
  ]);
  const now = new Date();
  const host = hostOf(thread);
  const visible = thread._count.replies;

  return (
    <Page key={thread.id}>
      <header className="head">
        <span aria-hidden className="mesh" />
        <Path href="/discussions" label="Discussions" />
        <h1 className="title max-w-[28ch] text-[clamp(1.75rem,3.2vw,2.75rem)] break-words">{thread.title}</h1>
      </header>
      <div className="columns">
        <div className="max-w-[50rem]">
          {thread.hiddenAt && (
            <p className="mb-6 rounded-lg bg-hot-soft px-4 py-3 font-semibold text-hot">
              This discussion is hidden. Only staff can see it.
            </p>
          )}
          <article>
            <PostHead post={thread} now={now}>
              {person && (
                <PostMenu
                  kind="thread"
                  id={thread.id}
                  mine={thread.authorId === person.id}
                  moderator={moderator}
                  hidden={thread.hiddenAt !== null}
                  locked={thread.lockedAt !== null}
                />
              )}
            </PostHead>
            <div className="mt-4 text-lg sm:ml-13">
              <PostText>{thread.body}</PostText>
            </div>
          </article>
          <section className="mt-10">
            <h2 className="heading border-b pb-3 text-xl">
              {visible === 0 ? "No replies yet" : visible === 1 ? "1 reply" : `${visible} replies`}
            </h2>
            <ul className="rows">
              {replies.map((reply) => {
                const mayHide = mayModerate(person, reply.branchId, host);
                if (reply.hiddenAt && !mayHide)
                  return (
                    <li key={reply.id} className="text-muted">
                      The club’s staff hid this reply.
                    </li>
                  );
                return (
                  <ViewTransition key={reply.id} enter="post" exit="post" update="post" default="none">
                    <li id={`r-${reply.id}`} className={`scroll-mt-24 ${reply.hiddenAt ? "opacity-70" : ""}`}>
                      <PostHead post={reply} now={now}>
                        {reply.hiddenAt && <span className="font-semibold text-hot">Hidden</span>}
                        {person && (
                          <PostMenu
                            kind="reply"
                            id={reply.id}
                            mine={reply.authorId === person.id}
                            moderator={mayHide}
                            hidden={reply.hiddenAt !== null}
                          />
                        )}
                      </PostHead>
                      <div className="mt-2.5 sm:ml-13">
                        <PostText>{reply.body}</PostText>
                      </div>
                    </li>
                  </ViewTransition>
                );
              })}
            </ul>
            <Pagination path={`/discussions/${thread.id}`} params={{}} page={page} total={total} size={REPLIES_PER_PAGE} />
          </section>
          <div className="mt-8">
            {thread.lockedAt || thread.hiddenAt ? (
              <p className="flex items-center gap-3 rounded-lg bg-sunken px-4 py-3">
                <Icon name="lock" className="size-5 text-muted" />
                This discussion is closed to new replies.
              </p>
            ) : person ? (
              <ReplyForm threadId={thread.id}>
                <Avatar name={person.name} color={person.branch?.color} size={40} />
              </ReplyForm>
            ) : (
              <JoinIn next={`/discussions/${thread.id}`} text="Join your branch to reply." />
            )}
          </div>
        </div>
        <Subject thread={thread} others={others} now={now} />
      </div>
      {person && <Toasts />}
    </Page>
  );
}
