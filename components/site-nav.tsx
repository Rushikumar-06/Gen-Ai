"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SiteNav({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="-mx-2 flex flex-wrap">
      {links.map(({ href, label }) => {
        const active = path === href || path.startsWith(`${href}/`);
        return (
          <Link
            key={href + label}
            href={href}
            aria-current={active ? "page" : undefined}
            className="group flex min-h-11 items-center px-2 font-semibold sm:px-3"
          >
            <span className={`px-1 ${active ? "bg-sky" : "group-hover:bg-surface"}`}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
