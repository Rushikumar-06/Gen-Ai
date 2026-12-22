import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Empty, FORWARD, one, Page, PageIntro } from "@/components/ui";
import { searchSite } from "@/lib/queries";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const query = one((await searchParams).q).trim().slice(0, 100);
  const results = await searchSite(query, 25);
  const groups = Map.groupBy(results, ({ kind }) => kind);
  const tools = (
    <Form action="/search" role="search" className="flex w-full gap-2 sm:w-[min(34rem,100%)]">
      <label htmlFor="search-q" className="sr-only">
        Search the site
      </label>
      <input
        key={query}
        id="search-q"
        name="q"
        type="search"
        defaultValue={query}
        minLength={2}
        maxLength={100}
        required
        placeholder="Search articles, events, students"
        className="input"
      />
      <button className="button">Search</button>
    </Form>
  );
  return (
    <Page>
      <PageIntro title="Search" tools={tools} />
      {query.length < 2 && <Empty>Search articles, events, updates, discussions, projects, students and branches.</Empty>}
      {query.length >= 2 && results.length === 0 && (
        <Empty>Nothing matches “{query}”. Try a shorter or different word.</Empty>
      )}
      <div className="grid gap-12">
        {[...groups].map(([kind, items]) => (
          <section key={kind}>
            <h2 className="title mb-1 text-2xl">{kind}</h2>
            <ul className="rows">
              {items.map((item) => (
                <li key={item.href + item.title} className="group">
                  <h3 className="heading text-lg break-words">
                    <Link href={item.href} transitionTypes={FORWARD} className="after:absolute after:inset-0">
                      <span className="hop">{item.title}</span>
                    </Link>
                  </h3>
                  <p className="text-muted">{item.detail}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Page>
  );
}
