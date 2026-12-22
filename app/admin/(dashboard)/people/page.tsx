import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { revokeLink } from "@/app/admin/people-actions";
import { ActionButton } from "@/components/action-button";
import { AdminTitle, Badge } from "@/components/admin-ui";
import { Avatar } from "@/components/avatar";
import { BranchMenu, BranchName } from "@/components/branch";
import { Icon } from "@/components/icon";
import { InviteForm, PersonControls } from "@/components/people";
import { Empty, one } from "@/components/ui";
import { canInvite, canManage, isSuper, managesPeople, roleLabel } from "@/lib/access";
import { requireAdmin, withinReach } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { BRANCH, listBranches } from "@/lib/queries";
import { formatDateTime } from "@/lib/rules";

export const metadata: Metadata = { title: "Staff" };

export default async function PeoplePage({ searchParams }: PageProps<"/admin/people">) {
  const me = await requireAdmin();
  if (!managesPeople(me) || !me.canInvite) notFound();
  const all = isSuper(me);
  const branches = all ? await listBranches() : [];
  const wanted = one((await searchParams).branch);
  const branch = branches.find(({ slug }) => slug === wanted);
  const within = { ...(branch && { branchId: branch.id }), ...withinReach(me) };
  const [people, links] = await Promise.all([
    prisma.person.findMany({
      where: { role: { not: "STUDENT" }, ...within },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        branchId: true,
        canInvite: true,
        suspendedAt: true,
        ...BRANCH,
      },
      orderBy: [{ role: "asc" }, { name: "asc" }],
    }),
    prisma.accessLink.findMany({
      where: { usedAt: null, expiresAt: { gt: new Date() }, ...within },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const choices = branches.map(({ id, name, college }) => ({ id, name, college }));
  const own = me.branch && me.branchId ? { id: me.branchId, name: me.branch.name, college: me.branch.college } : undefined;
  return (
    <>
      <AdminTitle
        title="Staff"
        note={all ? "Who can open this admin, and what they look after." : `Who looks after ${me.branch?.name}.`}
      >
        {all && <BranchMenu branches={branches} path="/admin/people" params={{}} current={branch} />}
      </AdminTitle>
      <div className="columns">
        <div className="column">
          <section>
            <h2 className="sr-only">Accounts</h2>
            {people.length === 0 && <Empty icon="branch">Nobody looks after {branch?.name} yet.</Empty>}
            <ul className="list empty:hidden">
              {people.map((person) => {
                const row = (
                  <>
                    <Avatar name={person.name} color={person.branch?.color} size={44} />
                    <span className="min-w-0 flex-1">
                      <span className="heading block text-lg break-words">{person.name}</span>
                      <span className="block wrap-anywhere text-muted">{person.email}</span>
                      <span className="flex flex-wrap items-center gap-x-3 text-[0.9375rem]">
                        <span className="font-semibold">{roleLabel(person.role)}</span>
                        {person.role !== "SUPER_ADMIN" && (
                          <span className="text-muted">
                            <BranchName branch={person.branch} />
                          </span>
                        )}
                        {person.suspendedAt && <Badge tone="hot">Suspended</Badge>}
                      </span>
                    </span>
                  </>
                );
                return (
                  <li key={person.id} className="sm:px-6!">
                    {canManage(me, person) ? (
                      <details className="more">
                        <summary>
                          {row}
                          <Icon name="plus" />
                          <span className="sr-only">Manage</span>
                        </summary>
                        <PersonControls
                          key={`${person.role}-${person.branchId}-${person.canInvite}`}
                          person={{ ...person, suspended: person.suspendedAt !== null }}
                          branches={all ? choices : undefined}
                        />
                      </details>
                    ) : (
                      <div className="flex items-center gap-4">
                        {row}
                        {person.id === me.id && <Badge tone="quiet">You</Badge>}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
          {links.length > 0 && (
            <section>
              <h2 className="heading mb-3 text-xl">Links nobody has used yet</h2>
              <ul className="list">
                {links.map((link) => (
                  <li key={link.id} className="flex flex-wrap items-center justify-between gap-x-5 sm:px-6!">
                    <div className="min-w-0">
                      <p className="font-semibold wrap-anywhere">{link.email}</p>
                      <p className="text-muted">
                        {link.personId ? "New password" : "Invite"} as {roleLabel(link.role)}, works until{" "}
                        {formatDateTime(link.expiresAt)}
                      </p>
                    </div>
                    {canManage(me, { ...link, id: link.personId ?? link.id }) && (
                      <ActionButton
                        action={revokeLink.bind(null, link.id)}
                        question={`Cancel the link for ${link.email}?`}
                        done="Link cancelled"
                        className="text-button text-danger"
                      >
                        Cancel link<span className="sr-only"> for {link.email}</span>
                      </ActionButton>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        {(all || canInvite(me, "CONTENT_MANAGER", me.branchId)) && (
          <section className="panel">
            <h2 className="heading mb-4 text-xl">Invite someone</h2>
            <InviteForm branches={choices} only={all ? undefined : own} at={branch?.id} />
          </section>
        )}
      </div>
    </>
  );
}
