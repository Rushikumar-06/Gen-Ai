import type { Metadata } from "next";
import Link from "next/link";
import { moderate, type Decision } from "@/app/(public)/discussions/actions";
import { ActionButton } from "@/components/action-button";
import { AdminTitle, Badge } from "@/components/admin-ui";
import { PostHead } from "@/components/discussion";
import { Empty, href, one, Tabs } from "@/components/ui";
import { isSuper } from "@/lib/access";
import { requireAdmin } from "@/lib/admin";
import { REPORT_REASONS } from "@/lib/content";
import { listModerated } from "@/lib/discussions";

export const metadata: Metadata = { title: "Discussions" };

const TABS = { reported: "Reported", hidden: "Hidden", all: "Latest" };

export default async function DiscussionsPage({ searchParams }: PageProps<"/admin/discussions">) {
  const admin = await requireAdmin();
  const wanted = one((await searchParams).show);
  const show = wanted === "hidden" || wanted === "all" ? wanted : "reported";
  const posts = await listModerated(admin, show);
  const now = new Date();
  return (
    <>
      <AdminTitle
        title="Discussions"
        note={
          isSuper(admin) || !admin.branch
            ? "Posts go live straight away. Hide the ones that shouldn’t be there."
            : `Posts by ${admin.branch.name} students, and on its events and articles.`
        }
      />
      <div className="mb-6">
        <Tabs
          label="Posts"
          items={Object.entries(TABS).map(([key, label]) => ({
            href: href("/admin/discussions", { show: key === "reported" ? undefined : key }),
            label,
            active: key === show,
          }))}
        />
      </div>
      {posts.length === 0 && (
        <Empty icon="chat">
          {show === "reported" ? "No open reports." : show === "hidden" ? "Nothing is hidden." : "No discussions yet."}
        </Empty>
      )}
      <ul className="list empty:hidden">
        {posts.map((post) => {
          const reasons = Map.groupBy(post.reports, ({ reason }) => reason);
          const act = (decision: Decision, label: string, done: string, className?: string) => (
            <ActionButton action={moderate.bind(null, post.kind, post.id, decision)} done={done} className={className}>
              {label}
            </ActionButton>
          );
          return (
            <li key={post.id} className="grid gap-3 py-5! sm:px-6!">
              <PostHead post={post} now={now}>
                {post.hiddenAt && <Badge tone="hot">Hidden</Badge>}
                {post.lockedAt && <Badge tone="quiet">Closed</Badge>}
              </PostHead>
              <div className="min-w-0 sm:ml-13">
                <h2 className="heading text-lg break-words">
                  <Link
                    href={`/discussions/${post.threadId}${post.kind === "reply" ? `#r-${post.id}` : ""}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {post.kind === "reply" ? `Reply in “${post.title}”` : post.title}
                  </Link>
                </h2>
                <p className="mt-1 line-clamp-4 max-w-3xl break-words whitespace-pre-line">{post.body}</p>
                {reasons.size > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {[...reasons].map(([reason, list]) => (
                      <li key={reason}>
                        <Badge tone="hot">
                          {REPORT_REASONS[reason as keyof typeof REPORT_REASONS] ?? reason}
                          {list.length > 1 && ` (${list.length})`}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-1.5 flex flex-wrap items-center gap-x-6">
                  {post.hiddenAt
                    ? act("show", "Show again", "It’s visible again")
                    : act("hide", "Hide", "Hidden. Only staff can see it now.", "text-button text-danger")}
                  {post.reports.length > 0 && act("keep", "Keep it", "Kept. The reports are closed.")}
                  {post.kind === "thread" &&
                    (post.lockedAt
                      ? act("unlock", "Open to new replies", "Open to new replies")
                      : act("lock", "Close to new replies", "Closed to new replies"))}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
