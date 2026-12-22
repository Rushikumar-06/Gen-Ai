import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, Badge } from "@/components/admin-ui";
import { Avatar } from "@/components/avatar";
import { BranchMenu, BranchName } from "@/components/branch";
import { Icon } from "@/components/icon";
import { PersonControls } from "@/components/people";
import { Empty, href, one, pageNumber, Pagination, SearchField, Tabs } from "@/components/ui";
import { isSuper, managesPeople } from "@/lib/access";
import { ADMIN_PAGE_SIZE, adminPage, requireAdmin, withinReach } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { BRANCH, listBranches } from "@/lib/queries";
import { formatDate } from "@/lib/rules";

export const metadata: Metadata = { title: "Students" };

export default async function StudentsPage({ searchParams }: PageProps<"/admin/students">) {
  const me = await requireAdmin();
  if (!managesPeople(me)) notFound();
  const all = isSuper(me);
  const params = await searchParams;
  const query = one(params.q).trim().slice(0, 100);
  const suspended = one(params.show) === "suspended" ? "suspended" : undefined;
  const page = pageNumber(params.page);
  const branches = all ? await listBranches() : [];
  const branch = branches.find(({ slug }) => slug === one(params.branch));
  const contains = { contains: query, mode: "insensitive" } as const;
  const where = {
    role: "STUDENT" as const,
    ...withinReach(me),
    ...(branch && { branchId: branch.id }),
    ...(suspended && { suspendedAt: { not: null } }),
    ...(query && { OR: [{ name: contains }, { email: contains }] }),
  };
  const [students, total] = await Promise.all([
    prisma.person.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        branchId: true,
        canInvite: true,
        suspendedAt: true,
        createdAt: true,
        profile: { select: { handle: true, isPublic: true } },
        ...BRANCH,
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...adminPage(page),
    }),
    prisma.person.count({ where }),
  ]);
  const choices = branches.map(({ id, name, college }) => ({ id, name, college }));
  const kept = { q: query, show: suspended, branch: branch?.slug };

  return (
    <>
      <AdminTitle
        title="Students"
        note={all ? "Everyone who has signed up." : `Everyone who signed up for ${me.branch?.name}.`}
      />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Tabs
          label="Accounts"
          items={[
            { href: href("/admin/students", { ...kept, show: undefined }), label: "All", active: !suspended },
            { href: href("/admin/students", { ...kept, show: "suspended" }), label: "Suspended", active: !!suspended },
          ]}
        />
        <div className="flex flex-wrap gap-2 max-sm:w-full">
          <BranchMenu branches={branches} path="/admin/students" params={{ ...kept, branch: undefined }} current={branch} />
          <SearchField path="/admin/students" label="Search students" query={query} hidden={{ ...kept, q: undefined }} />
        </div>
      </div>
      {students.length === 0 && (
        <Empty icon="student">
          {query || suspended || branch || page > 1 ? "Nobody matches." : "Nobody has signed up yet."}
        </Empty>
      )}
      <ul className="list empty:hidden">
        {students.map((student) => (
          <li key={student.id} className="sm:px-6!">
            <details className="more">
              <summary>
                <Avatar name={student.name} color={student.branch?.color} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="heading block text-lg break-words">{student.name}</span>
                  <span className="block wrap-anywhere text-muted">{student.email}</span>
                  <span className="flex flex-wrap items-center gap-x-3 text-[0.9375rem] text-muted">
                    {all && <BranchName branch={student.branch} />}
                    <span>Joined {formatDate(student.createdAt)}</span>
                    {student.suspendedAt && <Badge tone="hot">Suspended</Badge>}
                  </span>
                </span>
                <Icon name="plus" />
                <span className="sr-only">Manage</span>
              </summary>
              {student.profile?.isPublic && !student.suspendedAt && (
                <p className="pt-2">
                  <Link href={`/students/${student.profile.handle}`} className="link inline-flex min-h-11 items-center">
                    See their profile
                  </Link>
                </p>
              )}
              <PersonControls
                person={{ ...student, suspended: student.suspendedAt !== null }}
                branches={all ? choices : undefined}
              />
            </details>
          </li>
        ))}
      </ul>
      <Pagination path="/admin/students" params={kept} page={page} total={total} size={ADMIN_PAGE_SIZE} />
    </>
  );
}
