import Link from "next/link";
import { EventList } from "@/components/event";
import { Empty, href, one, Page, PageIntro, pageNumber, Pagination, Tabs } from "@/components/ui";
import { getPageText, listCategories, listEvents, PAGE_SIZE } from "@/lib/queries";

export const generateMetadata = () => getPageText("events");

export default async function EventsPage({ searchParams }: PageProps<"/events">) {
  const params = await searchParams;
  const past = one(params.tab) === "past";
  const tab = past ? "past" : undefined;
  const page = pageNumber(params.page);
  const now = new Date();
  const categories = await listCategories("EVENT");
  const category = categories.find(({ slug }) => slug === one(params.type))?.slug;
  const [text, { items, total }] = await Promise.all([
    getPageText("events"),
    listEvents({ past, category, page, now }),
  ]);

  return (
    <Page>
      <PageIntro title={text.title}>{text.description}</PageIntro>
      <div className="mb-10 flex flex-wrap items-center justify-between gap-x-10 gap-y-3">
        <Tabs
          label="Event dates"
          items={[
            { href: href("/events", { type: category }), label: "Upcoming", active: !past },
            { href: href("/events", { tab: "past", type: category }), label: "Past", active: past },
          ]}
        />
        <Tabs
          label="Event types"
          items={[
            { href: href("/events", { tab }), label: "All types", active: !category },
            ...categories.map(({ slug, name }) => ({
              href: href("/events", { tab, type: slug }),
              label: name,
              active: slug === category,
            })),
          ]}
        />
      </div>
      {items.length > 0 ? (
        <EventList events={items} now={now} />
      ) : (
        <Empty icon="calendar">
          {category ? (
            <>
              No {past ? "past" : "upcoming"} events of this type.{" "}
              <Link className="link" href={href("/events", { tab })}>
                Show all types
              </Link>
            </>
          ) : past ? (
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
      <Pagination path="/events" params={{ tab, type: category }} page={page} total={total} size={PAGE_SIZE} />
    </Page>
  );
}
