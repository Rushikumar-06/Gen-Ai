import type { Metadata } from "next";
import { AdminTitle } from "@/components/admin-ui";
import { Empty, one, pageNumber, Pagination } from "@/components/ui";
import { ADMIN_PAGE_SIZE, adminPage, requireSuper } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/rules";

export const metadata: Metadata = { title: "Activity" };

export default async function ActivityPage({ searchParams }: PageProps<"/admin/activity">) {
  await requireSuper();
  const page = pageNumber(one((await searchParams).page));
  const [entries, total] = await Promise.all([
    prisma.auditLog.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }], ...adminPage(page) }),
    prisma.auditLog.count(),
  ]);
  return (
    <>
      <AdminTitle title="Activity" note="Who changed what, newest first." />
      {entries.length === 0 && <Empty icon="log">No changes recorded yet.</Empty>}
      <ul className="list empty:hidden">
        {entries.map((entry) => (
          <li key={entry.id} className="flex flex-wrap justify-between gap-x-8 sm:px-6!">
            <p className="min-w-0 break-words">
              <span className="font-semibold">{entry.adminName}</span> {entry.action.toLowerCase()}{" "}
              <span className="font-semibold">{entry.target}</span>
            </p>
            <time dateTime={entry.createdAt.toISOString()} className="text-muted">
              {formatDateTime(entry.createdAt)}
            </time>
          </li>
        ))}
      </ul>
      <Pagination path="/admin/activity" params={{}} page={page} total={total} size={ADMIN_PAGE_SIZE} />
    </>
  );
}
