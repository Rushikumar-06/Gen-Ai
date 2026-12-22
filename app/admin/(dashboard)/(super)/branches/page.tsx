import type { Metadata } from "next";
import Link from "next/link";
import { AdminTitle } from "@/components/admin-ui";
import { BranchName } from "@/components/branch";
import { BranchForm } from "@/components/branch-editor";
import { byCollege } from "@/components/branch-options";
import { Icon } from "@/components/icon";
import { Empty } from "@/components/ui";
import { requireSuper } from "@/lib/admin";
import { STRANDS } from "@/lib/content";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Branches" };

export default async function BranchesPage() {
  await requireSuper();
  const branches = await prisma.branch.findMany({
    orderBy: [{ college: "asc" }, { name: "asc" }],
    include: {
      people: { where: { role: "BRANCH_PRESIDENT" }, select: { name: true }, orderBy: { name: "asc" } },
      _count: { select: { people: { where: { role: "STUDENT" } }, events: true, articles: true } },
    },
  });
  const colors = Object.keys(STRANDS);
  const used = branches.map(({ color }) => color);
  const count = (color: string) => used.filter((value) => value === color).length;
  const next = colors.reduce((best, color) => (count(color) < count(best) ? color : best), colors[0]);
  const colleges = [...new Set(branches.map(({ college }) => college))];

  return (
    <>
      <AdminTitle title="Branches" note="Students choose one of these when they sign up." />
      <div className="columns">
        <div className="column">
          {branches.length === 0 && (
            <Empty icon="branch">Add the first branch. Sign-up opens once there’s one to choose.</Empty>
          )}
          {byCollege(branches).map(([college, items]) => (
            <section key={college}>
              <h2 className="heading mb-3 text-xl">{college}</h2>
              <ul className="list">
                {items.map((branch) => {
                  const { people, _count: total } = branch;
                  return (
                    <li key={branch.id} className="sm:px-6!">
                      <details className="more">
                        <summary>
                          <span className="min-w-0 flex-1">
                            <span className="heading block text-lg break-words">
                              <BranchName branch={branch} />
                            </span>
                            <span className="block text-[0.9375rem] text-muted">
                              {people.length > 0 ? `Led by ${people.map(({ name }) => name).join(", ")}` : "No president yet"}
                              {`, ${total.people} ${total.people === 1 ? "student" : "students"}, ${total.events} ${total.events === 1 ? "event" : "events"}`}
                            </span>
                          </span>
                          <Icon name="plus" />
                          <span className="sr-only">Edit</span>
                        </summary>
                        <div className="pt-4 pb-3">
                          <BranchForm branch={branch} colleges={colleges} color={branch.color} />
                          <Link href={`/branches/${branch.slug}`} className="link mt-4 inline-flex min-h-11 items-center">
                            Open its page
                          </Link>
                        </div>
                      </details>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
        <section className="panel">
          <h2 className="heading mb-4 text-xl">Add a branch</h2>
          <BranchForm key={branches.length} colleges={colleges} color={next} />
        </section>
      </div>
    </>
  );
}
