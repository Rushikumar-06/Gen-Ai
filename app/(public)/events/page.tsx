import type { Metadata } from "next";
import Link from "next/link";
import { EventRow } from "@/components/event";
import { Empty, one, PageIntro, pageNumber, Pagination, Tabs } from "@/components/ui";
import { listEvents, PAGE_SIZE } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Events",
  description: "Hackathons, workshops and seminars run by GenAI Club.",
};

export default async function EventsPage({ searchParams }: PageProps<"/events">) {
  const params = await searchParams;
  const past = one(params.tab) === "past";
  const page = pageNumber(params.page);
  const now = new Date();
  const { items, total } = await listEvents({ past, page, now });

  return (
    <div className="shell">
      <PageIntro title="Events">Hackathons, workshops and seminars run by the club.</PageIntro>
      <div className="mb-8">
        <Tabs
          label="Event dates"
          items={[
            { href: "/events", label: "Upcoming", active: !past },
            { href: "/events?tab=past", label: "Past", active: past },
          ]}
        />
      </div>
      {items.length > 0 ? (
        <ul>
          {items.map((event) => (
            <EventRow key={event.id} event={event} now={now} />
          ))}
        </ul>
      ) : (
        <Empty>
          {past ? (
            "No past events yet."
          ) : (
            <>
              Nothing is scheduled yet.{" "}
              <Link className="link" href="/events?tab=past">
                Look at past events
              </Link>
            </>
          )}
        </Empty>
      )}
      <Pagination
        path="/events"
        params={{ tab: past ? "past" : undefined }}
        page={page}
        total={total}
        size={PAGE_SIZE}
      />
    </div>
  );
}
