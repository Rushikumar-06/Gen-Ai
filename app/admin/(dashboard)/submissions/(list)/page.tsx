import type { Metadata } from "next";
import Link from "next/link";
import { AdminTitle } from "@/components/admin-ui";
import { BranchName } from "@/components/branch";
import { Icon } from "@/components/icon";
import { Empty, href, one, Tabs, Tag } from "@/components/ui";
import { isSuper } from "@/lib/access";
import { requireAdmin } from "@/lib/admin";
import { REVIEW_STATUSES, SUBMIT_KINDS } from "@/lib/content";
import { FORMER } from "@/lib/queries";
import { ago, daysUntil } from "@/lib/rules";
import { IN_REVIEW, listSubmissions } from "@/lib/submissions";

export const metadata: Metadata = { title: "Submissions" };

export default async function SubmissionsPage({ searchParams }: PageProps<"/admin/submissions">) {
  const admin = await requireAdmin();
  const wanted = one((await searchParams).status).toUpperCase();
  const status = IN_REVIEW.find((value) => value === wanted) ?? "SUBMITTED";
  const items = await listSubmissions(admin, status);
  const now = new Date();
  return (
    <>
      <AdminTitle
        title="Submissions"
        note={
          isSuper(admin) || !admin.branch
            ? "What students have sent for the site, oldest first."
            : `What ${admin.branch.name} students have sent for the site, oldest first.`
        }
      />
      <div className="mb-6">
        <Tabs
          label="Status"
          items={IN_REVIEW.map((value) => ({
            href: href("/admin/submissions", { status: value === "SUBMITTED" ? undefined : value.toLowerCase() }),
            label: REVIEW_STATUSES[value],
            active: value === status,
          }))}
        />
      </div>
      {items.length === 0 && (
        <Empty icon="review">
          {status === "SUBMITTED" ? "Nothing is waiting. New submissions show up here." : "Nothing here."}
        </Empty>
      )}
      <ul className="list empty:hidden">
        {items.map((item) => {
          const days = item.submittedAt ? -daysUntil(item.submittedAt, now) : 0;
          return (
            <li key={item.id} className="group flex flex-wrap items-center justify-between gap-x-8 gap-y-1.5 sm:px-6!">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-x-3.5 text-[0.9375rem]">
                  <span className="text-muted">{SUBMIT_KINDS[item.kind].label}</span>
                  {item.category && <Tag category={item.category} />}
                </p>
                <h2 className="heading text-lg break-words">
                  <Link href={`/admin/submissions/${item.kind}/${item.id}`} className="after:absolute after:inset-0">
                    {item.title}
                  </Link>
                </h2>
                <p className="flex flex-wrap gap-x-3 text-[0.9375rem] text-muted">
                  <span className="text-ink">{item.submittedBy?.name ?? FORMER}</span>
                  {isSuper(admin) && <BranchName branch={item.branch} />}
                </p>
              </div>
              {item.submittedAt && (
                <p className={`flex items-center gap-2 text-[0.9375rem] ${status === "SUBMITTED" && days >= 5 ? "font-semibold text-hot" : "text-muted"}`}>
                  <Icon name="clock" className="size-5" />
                  {status === "SUBMITTED" && days >= 5 ? `Waiting ${days} days` : `Sent ${ago(item.submittedAt, now)}`}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
