import type { Metadata } from "next";
import { removePerson, revokeLink } from "@/app/admin/people-actions";
import { ActionButton } from "@/components/action-button";
import { AdminTitle, Badge } from "@/components/admin-ui";
import { Avatar } from "@/components/avatar";
import { InviteForm, PersonControls } from "@/components/people";
import { requireOwner } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/rules";

export const metadata: Metadata = { title: "People" };

export default async function PeoplePage() {
  const me = await requireOwner();
  const [people, links] = await Promise.all([
    prisma.admin.findMany({
      select: { id: true, name: true, email: true, role: true },
      orderBy: [{ role: "asc" }, { name: "asc" }],
    }),
    prisma.adminLink.findMany({
      where: { usedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return (
    <>
      <AdminTitle title="People" note="Who can sign in to this admin." />
      <div className="columns">
        <div className="column">
          <section>
            <h2 className="sr-only">Accounts</h2>
            <ul className="list">
              {people.map((person) => (
                <li key={person.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 sm:px-6!">
                  <Avatar name={person.name} size={44} />
                  <div className="min-w-60 flex-1">
                    <h3 className="heading text-lg break-words">{person.name}</h3>
                    <p className="break-all text-muted">{person.email}</p>
                  </div>
                  {person.id === me.id ? (
                    <Badge tone="quiet">You, owner</Badge>
                  ) : (
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 max-sm:basis-full">
                      <PersonControls id={person.id} name={person.name} role={person.role} />
                      <ActionButton
                        action={removePerson.bind(null, person.id)}
                        question={`Remove ${person.name}? They’re signed out straight away. What they published stays.`}
                        done={`Removed ${person.name}`}
                        className="text-button text-danger"
                      >
                        Remove<span className="sr-only"> {person.name}</span>
                      </ActionButton>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
          {links.length > 0 && (
            <section>
              <h2 className="heading mb-3 text-xl">Unused links</h2>
              <ul className="list">
                {links.map((link) => (
                  <li key={link.id} className="flex flex-wrap items-center justify-between gap-x-5 sm:px-6!">
                    <div className="min-w-0">
                      <p className="font-semibold break-all">{link.email}</p>
                      <p className="text-muted">
                        {link.adminId ? "Password reset" : `Invite as ${link.role === "OWNER" ? "an owner" : "an editor"}`}, works
                        until {formatDateTime(link.expiresAt)}
                      </p>
                    </div>
                    <ActionButton
                      action={revokeLink.bind(null, link.id)}
                      question={`Cancel the link for ${link.email}?`}
                      done="Link cancelled"
                      className="text-button text-danger"
                    >
                      Cancel link<span className="sr-only"> for {link.email}</span>
                    </ActionButton>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <section className="panel">
          <h2 className="heading mb-4 text-xl">Invite someone</h2>
          <InviteForm />
        </section>
      </div>
    </>
  );
}
