import Link from "next/link";
import { ViewTransition } from "react";
import { colorOf } from "@/lib/content";

export const one = (value: string | string[] | undefined) =>
  ((Array.isArray(value) ? value[0] : value) ?? "").replaceAll("\0", "");

export const pageNumber = (value: string | string[] | undefined) =>
  Math.min(Math.max(Number.parseInt(one(value), 10) || 1, 1), 10_000);

export function href(path: string, params: Record<string, string | number | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params))
    if (value && !(key === "page" && value === 1)) query.set(key, String(value));
  return query.size ? `${path}?${query}` : path;
}

export function Page({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}

export function Tag({ category }: { category: { name: string; color: string } }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[0.9375rem] font-semibold">
      <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: colorOf(category.color).ground }} />
      {category.name}
    </span>
  );
}

export function Tabs({
  label,
  items,
}: {
  label: string;
  items: { href: string; label: string; active: boolean; color?: string }[];
}) {
  return (
    <nav aria-label={label} className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          scroll={false}
          className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-4 font-semibold transition-colors ${item.active ? "border border-transparent bg-ink text-bg" : "border bg-surface hover:border-control"}`}
        >
          {item.color && (
            <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: colorOf(item.color).ground }} />
          )}
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function Pagination({
  path,
  params,
  page,
  total,
  size,
}: {
  path: string;
  params: Record<string, string | undefined>;
  page: number;
  total: number;
  size: number;
}) {
  const pages = Math.ceil(total / size);
  if (pages < 2) return null;
  return (
    <nav aria-label="Pages" className="mt-12 flex flex-wrap items-center gap-4">
      {page > 1 && (
        <Link className="button-quiet" href={href(path, { ...params, page: page - 1 })}>
          Previous page
        </Link>
      )}
      <span className="text-muted">
        Page {page} of {pages}
      </span>
      {page < pages && (
        <Link className="button-quiet" href={href(path, { ...params, page: page + 1 })}>
          Next page
        </Link>
      )}
    </nav>
  );
}

export function PageIntro({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="mb-8">
      <h1 className="title text-[clamp(2.25rem,5vw,3.5rem)]">{title}</h1>
      {children && <p className="mt-3 max-w-2xl text-lg text-muted">{children}</p>}
    </header>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="panel text-lg">{children}</p>;
}

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
