import Link from "next/link";
import { colorClass } from "@/lib/content";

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

export function Tag({ category }: { category: { name: string; color: string } }) {
  return (
    <span className={`px-1.5 py-0.5 text-sm font-semibold ${colorClass(category.color)}`}>{category.name}</span>
  );
}

export function Tabs({
  label,
  items,
}: {
  label: string;
  items: { href: string; label: string; active: boolean; tint?: string }[];
}) {
  return (
    <nav aria-label={label} className="-mx-1 flex flex-wrap">
      {items.map((item) => (
        <Link
          key={item.label}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          scroll={false}
          className="group flex min-h-11 items-center px-1 font-semibold"
        >
          <span
            className={`px-2 py-1 ${item.active ? (item.tint ?? "bg-yellow") : "text-muted group-hover:bg-surface group-hover:text-ink"}`}
          >
            {item.label}
          </span>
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

export function PageIntro({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="pt-10 pb-8 sm:pt-16">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">{title}</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">{children}</p>
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="bg-surface px-6 py-10 text-lg">{children}</p>;
}
