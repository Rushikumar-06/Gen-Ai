"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Icon, iconFor } from "./icon";

export type NavItem = { href: string; label: string; count?: number };

function useActive() {
  const path = usePathname();
  return (href: string) => path === href || (href !== "/" && href !== "/admin" && path.startsWith(`${href}/`));
}

function Pending() {
  const { pending } = useLinkStatus();
  return <span aria-hidden className="pending ml-auto hidden h-4 w-2 bg-accent xl:block" data-on={pending} />;
}

function Count({ value, className }: { value?: number; className: string }) {
  if (!value) return null;
  return (
    <span className={`rounded-md bg-accent px-1.5 text-xs leading-5 font-bold text-bg ${className}`}>
      {value > 99 ? "99+" : value}
      <span className="sr-only"> new</span>
    </span>
  );
}

export function SideNav({ links }: { links: NavItem[] }) {
  const active = useActive();
  return (
    <nav aria-label="Main">
      <ul className="grid gap-1">
        {links.map(({ href, label, count }) => (
          <li key={href + label}>
            <Link href={href} className="nav-link" aria-current={active(href) ? "page" : undefined}>
              <Icon name={iconFor(href)} className="size-[1.375rem]" />
              <span className="max-w-full truncate">{label}</span>
              <Count value={count} className="max-xl:absolute max-xl:top-1 max-xl:right-2" />
              <Pending />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function BottomNav({ links, children }: { links: NavItem[]; children: React.ReactNode }) {
  const active = useActive();
  const path = usePathname();
  const sheet = useRef<HTMLDialogElement>(null);
  const tabs = links.slice(0, 4);
  const rest = links.slice(4);

  useEffect(() => sheet.current?.close(), [path]);

  return (
    <>
      <nav aria-label="Main" className="bottombar">
        {tabs.map(({ href, label, count }) => (
          <Link key={href + label} href={href} className="tab relative" aria-current={active(href) ? "page" : undefined}>
            <Icon name={iconFor(href)} className="size-[1.375rem]" />
            <span>{label}</span>
            <Count value={count} className="absolute top-0.5 left-1/2 ml-2" />
          </Link>
        ))}
        <button type="button" className="tab" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
          <Icon name="menu" className="size-[1.375rem]" />
          <span>More</span>
        </button>
      </nav>
      <dialog
        ref={sheet}
        className="sheet"
        aria-label="More pages"
        onClick={(event) => {
          if (event.target === event.currentTarget || (event.target as Element).closest("a")) sheet.current?.close();
        }}
      >
        <div className="flex items-center justify-between">
          <h2 className="heading text-xl">More</h2>
          <button type="button" className="icon-button" onClick={() => sheet.current?.close()}>
            <Icon name="close" />
            <span className="sr-only">Close</span>
          </button>
        </div>
        <ul className="mt-2">
          {rest.map(({ href, label }) => (
            <li key={href + label}>
              <Link
                href={href}
                aria-current={active(href) ? "page" : undefined}
                className="flex min-h-12 items-center gap-3 border-b text-lg font-semibold aria-[current]:text-accent"
              >
                <Icon name={iconFor(href)} />
                {label}
              </Link>
            </li>
          ))}
        </ul>
        {children}
      </dialog>
    </>
  );
}
