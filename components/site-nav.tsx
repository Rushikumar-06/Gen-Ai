"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/blog", label: "Articles", tint: "bg-sky" },
  { href: "/updates", label: "Updates", tint: "bg-peach" },
  { href: "/events", label: "Events", tint: "bg-mint" },
];

export function SiteNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="-mx-2 flex">
      {LINKS.map(({ href, label, tint }) => {
        const active = path === href || path.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className="group flex min-h-11 items-center px-2 font-semibold sm:px-3"
          >
            <span className={`px-1 ${active ? tint : "group-hover:bg-surface"}`}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
