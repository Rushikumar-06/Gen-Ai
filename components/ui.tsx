import Form from "next/form";
import Link from "next/link";
import { Fragment, ViewTransition } from "react";
import { colorOf } from "@/lib/content";
import { Icon, type IconName } from "./icon";
import { Mark } from "./mark";
import { Motion } from "./motion";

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

export const FORWARD = ["forward"];
const BACK = ["back"];
const TURN = { forward: "forward", back: "back", default: "page" };

export function Page({ children, arrivals }: { children: React.ReactNode; arrivals?: boolean }) {
  return (
    <ViewTransition enter={TURN} exit={TURN} default="none">
      <Motion arrivals={arrivals}>{children}</Motion>
    </ViewTransition>
  );
}

export function Headline({ text, className }: { text: string; className: string }) {
  return (
    <h1 className={`title ${className}`}>
      {text.split(/\s+/).map((word, i) => (
        <Fragment key={i}>
          <span className="headline-word">
            <span style={{ "--at": i } as React.CSSProperties}>{word}</span>
          </span>{" "}
        </Fragment>
      ))}
    </h1>
  );
}

export function Tag({ category }: { category: { name: string; color: string } }) {
  return (
    <span className="text-[0.9375rem] font-semibold" style={{ color: colorOf(category.color) }}>
      {category.name}
    </span>
  );
}

export function Tabs({
  label,
  items,
}: {
  label: string;
  items: { href: string; label: string; active: boolean }[];
}) {
  return (
    <nav aria-label={label} className="tabs">
      <Mark on={items.find(({ active }) => active)?.href} />
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          scroll={false}
          className="tab-link"
        >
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
    <nav aria-label="Pages" className="mt-14 flex flex-wrap items-center gap-4">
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

export function PageIntro({
  title,
  tools,
  children,
}: {
  title: string;
  tools?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="head flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
      <span aria-hidden className="mesh" />
      <div className="min-w-0">
        <h1 className="title text-[clamp(2rem,3.4vw,2.75rem)] break-words">{title}</h1>
        {children && <p className="mt-2 max-w-2xl text-muted">{children}</p>}
      </div>
      {tools}
    </header>
  );
}

export function Filters({ children }: { children: React.ReactNode }) {
  return <div className="mb-8 flex flex-wrap items-center justify-between gap-x-2 gap-y-3 sm:gap-x-8">{children}</div>;
}

export function SearchField({
  path,
  label,
  query,
  hidden = {},
}: {
  path: string;
  label: string;
  query: string;
  hidden?: Record<string, string | undefined>;
}) {
  return (
    <Form action={path} role="search" className="relative min-w-0 flex-1 basis-40 sm:w-64 sm:flex-none">
      {Object.entries(hidden).map(([name, value]) => value && <input key={name} type="hidden" name={name} value={value} />)}
      <label htmlFor="q" className="sr-only">
        {label}
      </label>
      <input
        key={query}
        id="q"
        name="q"
        type="search"
        defaultValue={query}
        maxLength={100}
        placeholder={label}
        className="input pr-11 text-ellipsis"
      />
      <button className="icon-button absolute inset-y-0 right-0 text-muted">
        <Icon name="search" className="size-5" />
        <span className="sr-only">Search</span>
      </button>
    </Form>
  );
}

export function Path({ href, label, children }: { href: string; label: string; children?: React.ReactNode }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-x-3 text-[0.9375rem]">
      <Link
        href={href}
        transitionTypes={BACK}
        className="group inline-flex min-h-11 items-center gap-2 font-semibold text-muted transition-colors hover:text-ink"
      >
        <Icon name="back" className="size-4 transition-transform group-hover:-translate-x-1" />
        {label}
      </Link>
      {children && (
        <>
          <span aria-hidden className="text-control">
            /
          </span>
          {children}
        </>
      )}
    </nav>
  );
}

export function Empty({ icon = "search", children }: { icon?: IconName; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-[0.875rem] border border-dashed border-control/60 px-6 py-14 text-center">
      <Icon name={icon} className="size-9 text-accent" />
      <p className="mt-4 max-w-md text-lg">{children}</p>
    </div>
  );
}

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
