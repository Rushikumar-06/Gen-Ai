import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Empty, one, Page, PageIntro } from "@/components/ui";
import { searchSite } from "@/lib/queries";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const query = one((await searchParams).q).trim().slice(0, 100);
  const results = await searchSite(query, 25);
  const groups = Map.groupBy(results, ({ kind }) => kind);
  return (
    <Page>
      <PageIntro title="Search" />
      <Form action="/search" role="search" className="mb-10 flex max-w-2xl gap-2">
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
          placeholder="Search articles, events and projects"
          className="input"
        />
        <button className="button">Search</button>
      </Form>
      {query.length >= 2 && results.length === 0 && (
        <Empty>Nothing matches “{query}”. Try a shorter or different word.</Empty>
      )}
      <div className="grid max-w-3xl gap-11">
        {[...groups].map(([kind, items]) => (
          <section key={kind}>
            <h2 className="heading mb-2 text-xl">{kind}</h2>
            <ul>
              {items.map((item) => (
                <li key={item.href + item.title} className="group relative border-t py-4">
                  <h3 className="heading text-lg">
                    <Link href={item.href} className="after:absolute after:inset-0">
                      <span className="draw">{item.title}</span>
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
