import Link from "next/link";
import { BranchMenu } from "@/components/branch";
import { ThreadRows } from "@/components/discussion";
import { Icon } from "@/components/icon";
import {
  Empty,
  Filters,
  href,
  one,
  Page,
  PageIntro,
  pageNumber,
  Pagination,
  Path,
  SearchField,
  Tabs,
} from "@/components/ui";
import { ABOUT, findSubject, listThreads, THREADS_PER_PAGE, type About } from "@/lib/discussions";
import { getPageText, listBranches } from "@/lib/queries";

export const generateMetadata = () => getPageText("discussions");

export default async function DiscussionsPage({ searchParams }: PageProps<"/discussions">) {
  const params = await searchParams;
  const on = one(params.on);
  const query = one(params.q).trim().slice(0, 100);
  const page = pageNumber(params.page);
  const [subject, branches, text] = await Promise.all([
    on ? findSubject(on) : null,
    listBranches(),
    getPageText("discussions"),
  ]);
  const branch = branches.find(({ slug }) => slug === one(params.branch));
  const wanted = subject ? on.split(":")[0] : one(params.about);
  const about = Object.hasOwn(ABOUT, wanted) ? (wanted as About) : undefined;
  const { items, total } = await listThreads({ about, id: subject?.id, branch: branch?.slug, query, page });
  const kept = subject ? { on, q: query, branch: branch?.slug } : { about, q: query, branch: branch?.slug };
  const filtered = Boolean(about || query || branch || page > 1);
  const start = (
    <Link href={subject ? `/discussions/new?about=${on}` : "/discussions/new"} className="button">
      <Icon name="plus" className="size-4" />
      Start a discussion
    </Link>
  );

  return (
    <Page key={subject?.id}>
      {subject ? (
        <header className="head">
          <span aria-hidden className="mesh" />
          <Path href="/discussions" label="Discussions" />
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
            <h1 className="title max-w-[26ch] text-[clamp(1.75rem,3vw,2.5rem)] break-words">About {subject.title}</h1>
            {start}
          </div>
        </header>
      ) : (
        <PageIntro title={text.title} tools={start}>
          {text.description}
        </PageIntro>
      )}
      <Filters>
        {!subject && (
          <Tabs
            label="What it’s about"
            items={[
              { href: href("/discussions", { ...kept, about: undefined }), label: "All", active: !about },
              ...Object.entries(ABOUT).map(([key, { label }]) => ({
                href: href("/discussions", { ...kept, about: key }),
                label,
                active: key === about,
              })),
            ]}
          />
        )}
        <div className="flex flex-wrap gap-2 max-sm:w-full">
          <BranchMenu branches={branches} path="/discussions" params={{ ...kept, branch: undefined }} current={branch} />
          <SearchField path="/discussions" label="Search discussions" query={query} hidden={{ ...kept, q: undefined }} />
        </div>
      </Filters>
      {items.length > 0 ? (
        <ThreadRows threads={items} now={new Date()} heading="h2" subjects={!subject} />
      ) : (
        <Empty icon="chat">
          {filtered && !subject ? (
            <>
              No discussions match.{" "}
              <Link className="link" href="/discussions">
                Show all discussions
              </Link>
            </>
          ) : (
            "Nobody has started one yet. Ask about an event, a hackathon or an article."
          )}
        </Empty>
      )}
      <Pagination path="/discussions" params={kept} page={page} total={total} size={THREADS_PER_PAGE} />
    </Page>
  );
}
