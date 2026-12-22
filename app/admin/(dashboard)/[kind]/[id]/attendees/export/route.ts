import { kindsOf } from "@/lib/access";
import { getAdmin, withinReach } from "@/lib/admin";
import { ATTENDEE_STATUSES } from "@/lib/attendees";
import { toCsv } from "@/lib/csv";
import { prisma } from "@/lib/prisma";
import { toInputValue } from "@/lib/rules";

const time = (date: Date | null) => (date ? toInputValue(date).replace("T", " ") : "");

export async function GET(_: Request, { params }: RouteContext<"/admin/[kind]/[id]/attendees/export">) {
  const admin = await getAdmin();
  if (!admin) return new Response("Sign in first.", { status: 401 });
  const { kind, id } = await params;
  const event =
    kind === "events" &&
    kindsOf(admin).includes("events") &&
    (await prisma.event.findFirst({
      where: { id, ...withinReach(admin) },
      select: {
        slug: true,
        regQuestion: true,
        registrations: {
          include: { branch: { select: { name: true, college: true } } },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        },
      },
    }));
  if (!event) return new Response("Not found", { status: 404 });
  const rows = event.registrations.map((person) => [
    person.name,
    person.email,
    person.phone,
    person.branch && `${person.branch.name}, ${person.branch.college}`,
    person.course,
    person.answer,
    ATTENDEE_STATUSES[person.status],
    time(person.createdAt),
    time(person.attendedAt),
  ]);
  const header = [
    "Name",
    "Email",
    "Phone",
    "Branch",
    "Course",
    event.regQuestion ?? "Answer",
    "Status",
    "Registered (IST)",
    "Arrived (IST)",
  ];
  return new Response(toCsv([header, ...rows]), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${event.slug}-attendees.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
