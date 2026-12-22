import Link from "next/link";
import { BranchMenu } from "@/components/branch";
import { EventList } from "@/components/event";
import { Empty, Filters, href, one, Page, PageIntro, pageNumber, Pagination, Tabs } from "@/components/ui";
import { getPageText, listBranches, listCategories, listEvents, PAGE_SIZE } from "@/lib/queries";

export const generateMetadata = () => getPageText("events");

export default async function EventsPage({ searchParams }: PageProps<"/events">) {
  const params = await searchParams;
  const past = one(params.tab) === "past";
  const tab = past ? "past" : undefined;
  const page = pageNumber(params.page);
  const now = new Date();
  const [categories, branches, text] = await Promise.all([
    listCategories("EVENT"),
    listBranches(),
    getPageText("events"),
  ]);
  const type = categories.find(({ slug }) => slug === one(params.type))?.slug;
  const branch = branches.find(({ slug }) => slug === one(params.branch));
  const { items, total } = await listEvents({ past, category: type, branch: branch?.slug, page, now });
  const kept = { tab, type, branch: branch?.slug };

  return (
    <Page>
      <PageIntro
        title={text.title}
        tools={
          <Tabs
            label="Event dates"
            items={[
              { href: href("/events", { ...kept, tab: undefined }), label: "Upcoming", active: !past },
              { href: href("/events", { ...kept, tab: "past" }), label: "Past", active: past },
            ]}
          />
        }
      >
        {text.description}
      </PageIntro>
      <Filters>
        <Tabs
          label="Event types"
          items={[
            { href: href("/events", { ...kept, type: undefined }), label: "All types", active: !type },
            ...categories.map(({ slug, name }) => ({
              href: href("/events", { ...kept, type: slug }),
              label: name,
              active: slug === type,
            })),
          ]}
        />
        <BranchMenu branches={branches} path="/events" params={{ tab, type }} current={branch} />
      </Filters>
      {items.length > 0 ? (
        <EventList events={items} now={now} />
      ) : (
        <Empty icon="calendar">
          {type || branch ? (
            <>
              No {past ? "past" : "upcoming"} events match.{" "}
              <Link className="link" href={href("/events", { tab })}>
                Show all {past ? "past" : "upcoming"} events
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
      <Pagination path="/events" params={kept} page={page} total={total} size={PAGE_SIZE} />
    </Page>
  );
}
