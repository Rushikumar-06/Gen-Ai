import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ReviewBadge } from "@/components/account";
import { AdminTitle } from "@/components/admin-ui";
import { Avatar } from "@/components/avatar";
import { BranchName } from "@/components/branch";
import { Icon } from "@/components/icon";
import { Markdown } from "@/components/markdown";
import { ReviewPanel } from "@/components/review-panel";
import { Tag } from "@/components/ui";
import { getContent } from "@/lib/admin";
import { SUBMIT_KINDS } from "@/lib/content";
import { prisma } from "@/lib/prisma";
import { FORMER } from "@/lib/queries";
import { ago, formatDateTime, readingMinutes } from "@/lib/rules";
import { isInReview, kindOf } from "@/lib/submissions";

export const metadata: Metadata = { title: "Review a submission" };

export default async function ReviewPage({ params }: PageProps<"/admin/submissions/[kind]/[id]">) {
  const { kind: value, id } = await params;
  const kind = kindOf(value);
  if (!kind) notFound();
  const content = await getContent(SUBMIT_KINDS[kind].kind, id);
  if (content.kind !== "articles" && content.kind !== "updates") notFound();
  const { item } = content;
  if (!isInReview(item.status)) redirect(`/admin/${content.kind}/${id}`);
  const student = item.submittedById
    ? await prisma.person.findUnique({
        where: { id: item.submittedById },
        select: { name: true, email: true, profile: { select: { handle: true, isPublic: true } } },
      })
    : null;
  const name = student?.name ?? FORMER;

  return (
    <>
      <AdminTitle title={item.title} back={{ href: "/admin/submissions", label: "Submissions" }} />
      <div className="columns">
        <div className="column">
          <article className="max-w-[46rem]">
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <ReviewBadge status={item.status} />
              <Tag category={item.category} />
              {content.kind === "articles" && (
                <span className="text-muted">{readingMinutes(content.item.body)} min read</span>
              )}
            </p>
            <p className="mt-4 mb-8 text-xl break-words whitespace-pre-line">{item.description}</p>
            {content.kind === "articles" ? (
              <Markdown>{content.item.body}</Markdown>
            ) : (
              <dl className="grid gap-4">
                <div>
                  <dt className="text-muted">From</dt>
                  <dd className="font-semibold break-words">{content.item.source}</dd>
                </div>
                <div>
                  <dt className="text-muted">Link</dt>
                  <dd>
                    {content.item.externalUrl && (
                      <a
                        href={content.item.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="link inline-flex min-h-11 items-center gap-2 break-all"
                      >
                        {content.item.externalUrl}
                        <Icon name="external" className="size-4" />
                      </a>
                    )}
                  </dd>
                </div>
                {content.item.deadline && (
                  <div>
                    <dt className="text-muted">Closes</dt>
                    <dd className="font-semibold">{formatDateTime(content.item.deadline)}</dd>
                  </div>
                )}
              </dl>
            )}
          </article>
        </div>
        <aside className="panel grid gap-6 lg:sticky lg:top-8">
          <div className="flex items-center gap-3.5">
            <Avatar name={name} color={item.branch?.color} size={44} />
            <div className="min-w-0">
              <p className="heading break-words">
                {student?.profile?.isPublic ? (
                  <Link href={`/students/${student.profile.handle}`} className="underline-offset-4 hover:underline">
                    {name}
                  </Link>
                ) : (
                  name
                )}
              </p>
              <p className="flex flex-wrap gap-x-3 text-[0.9375rem] text-muted">
                <BranchName branch={item.branch} />
                {item.submittedAt && <span>{ago(item.submittedAt, new Date())}</span>}
              </p>
            </div>
          </div>
          {item.reviewNote && (
            <div className="rounded-lg bg-sunken px-4 py-3">
              <p className="font-semibold">Your last note</p>
              <p className="mt-0.5 break-words whitespace-pre-line">{item.reviewNote}</p>
            </div>
          )}
          <ReviewPanel kind={kind} id={id} version={item.updatedAt.toISOString()} />
        </aside>
      </div>
    </>
  );
}
