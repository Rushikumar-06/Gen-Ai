import type { Metadata } from "next";
import Link from "next/link";
import { deleteContent } from "@/app/admin/actions";
import { ActionButton } from "@/components/action-button";
import { AdminTitle, StatusBadge } from "@/components/admin-ui";
import { BranchMenu, BranchName } from "@/components/branch";
import { Icon, iconFor } from "@/components/icon";
import { Empty, href, one, pageNumber, Pagination, SearchField, Tabs } from "@/components/ui";
import { isSuper } from "@/lib/access";
import { ADMIN_PAGE_SIZE, listContent, parseKind, requireKind } from "@/lib/admin";
import { KIND_LABELS } from "@/lib/content";
import { listBranches } from "@/lib/queries";
import { formatDate } from "@/lib/rules";

export async function generateMetadata({ params }: PageProps<"/admin/[kind]">): Promise<Metadata> {
  return { title: KIND_LABELS[parseKind((await params).kind)].many };
}

const STATUSES = { draft: "DRAFT", published: "PUBLISHED" } as const;

export default async function ContentListPage({ params, searchParams }: PageProps<"/admin/[kind]">) {
  const kind = parseKind((await params).kind);
  const admin = await requireKind(kind);
  const search = await searchParams;
  const query = one(search.q).trim().slice(0, 100);
  const status = (["draft", "published"] as const).find((value) => value === one(search.status));
  const page = pageNumber(search.page);
  const branches = isSuper(admin) ? await listBranches() : [];
  const branch = branches.find(({ slug }) => slug === one(search.branch));
  const kept = { q: query, status, branch: branch?.slug };
  const { items, total } = await listContent(kind, {
    query,
    status: status && STATUSES[status],
    branchId: branch?.id,
    page,
  });
  const { one: single, many } = KIND_LABELS[kind];
  const path = `/admin/${kind}`;

  return (
    <>
      <AdminTitle title={many} note={admin.branch && !isSuper(admin) ? `For ${admin.branch.name}` : undefined}>
        <Link href={`${path}/new`} className="button">
          <Icon name="plus" />
          New {single}
        </Link>
      </AdminTitle>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Tabs
          label="Status"
          items={[
            { href: href(path, { ...kept, status: undefined }), label: "All", active: !status },
            { href: href(path, { ...kept, status: "published" }), label: "Published", active: status === "published" },
            { href: href(path, { ...kept, status: "draft" }), label: "Drafts", active: status === "draft" },
          ]}
        />
        <div className="flex flex-wrap gap-2 max-sm:w-full">
          <BranchMenu branches={branches} path={path} params={{ ...kept, branch: undefined }} current={branch} />
          <SearchField
            path={path}
            query={query}
            label={`Search ${many.toLowerCase()}`}
            hidden={{ ...kept, q: undefined }}
          />
        </div>
      </div>
      {items.length === 0 && (
        <Empty icon={iconFor(path)}>
          {query || status || branch || page > 1 ? (
            <>
              Nothing matches.{" "}
              <Link href={path} className="link">
                Show all
              </Link>
            </>
          ) : (
            `Nothing here yet. Create the first ${single}.`
          )}
        </Empty>
      )}
      <ul className="list empty:hidden">
        {items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 sm:px-6!">
            <div className="min-w-0">
              <h2 className="heading text-lg break-words">
                <Link href={`${path}/${item.id}`} className="underline-offset-4 hover:underline">
                  {item.title}
                </Link>
              </h2>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
                <StatusBadge status={item.status} />
                {isSuper(admin) && <BranchName branch={item.branch} />}
                {item.startAt && <span>On {formatDate(item.startAt)}</span>}
                <span>Edited {formatDate(item.updatedAt)}</span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-5">
              {item._count && (
                <Link href={`${path}/${item.id}/attendees`} className="text-button">
                  Attendees ({item._count.registrations})<span className="sr-only"> for {item.title}</span>
                </Link>
              )}
              <a href={`/admin/preview/${kind}/${item.id}`} target="_blank" className="text-button">
                Preview<span className="sr-only"> {item.title} (opens in a new tab)</span>
              </a>
              <ActionButton
                action={deleteContent.bind(null, kind, item.id)}
                question={`Delete “${item.title}”?${item._count?.registrations ? ` This also deletes its ${item._count.registrations} registrations.` : ""} This can’t be undone.`}
                done={`Deleted the ${single}`}
                className="text-button text-danger"
              >
                Delete<span className="sr-only"> {item.title}</span>
              </ActionButton>
            </div>
          </li>
        ))}
      </ul>
      <Pagination path={path} params={kept} page={page} total={total} size={ADMIN_PAGE_SIZE} />
    </>
  );
}
