"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useLayoutEffect, useRef } from "react";
import { Icon, iconFor } from "./icon";

export type NavItem = { href: string; label: string; count?: number };
export type NavGroup = { title?: string; links: NavItem[] };

function useActive() {
  const path = usePathname();
  return (href: string) => path === href || (href !== "/" && href !== "/admin" && path.startsWith(`${href}/`));
}

function Count({ value, className }: { value?: number; className: string }) {
  if (!value) return null;
  return (
    <span className={`rounded-md bg-coral px-1.5 text-xs leading-5 font-bold text-[#2b0d00] ${className}`}>
      {value > 99 ? "99+" : value}
      <span className="sr-only"> new</span>
    </span>
  );
}

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function SideNav({ groups }: { groups: NavGroup[] }) {
  const active = useActive();
  const path = usePathname();
  const nav = useRef<HTMLElement>(null);
  const mark = useRef<HTMLSpanElement>(null);

  useBeforePaint(() => {
    const place = () => {
      const link = nav.current?.querySelector<HTMLElement>("[aria-current]");
      if (!mark.current) return;
      if (!link) return mark.current.removeAttribute("data-ready");
      mark.current.style.transform = `translateY(${link.offsetTop}px)`;
      mark.current.style.height = `${link.offsetHeight}px`;
      mark.current.getBoundingClientRect();
      mark.current.dataset.ready = "";
    };
    place();
    const watcher = new ResizeObserver(place);
    if (nav.current) watcher.observe(nav.current);
    return () => watcher.disconnect();
  }, [path]);

  return (
    <nav ref={nav} aria-label="Main" className="nav-list">
      <span ref={mark} aria-hidden className="nav-mark" />
      {groups.map(({ title, links }, i) => (
        <Fragment key={title ?? i}>
          {title && <h2 className="nav-title mt-4 mb-1 px-3.5 text-[0.9375rem] text-navy-ink/75">{title}</h2>}
          <ul className="grid gap-0.5">
            {links.map(({ href, label, count }) => (
              <li key={href + label}>
                <Link href={href} className="nav-link" aria-current={active(href) ? "page" : undefined}>
                  <Icon name={iconFor(href)} className="size-[1.375rem]" />
                  <span className="max-w-full truncate">{label}</span>
                  <Count value={count} className="absolute top-1.5 right-2 wide:static wide:ml-auto" />
                </Link>
              </li>
            ))}
          </ul>
        </Fragment>
      ))}
    </nav>
  );
}

export function CollapseMenu() {
  return (
    <button
      type="button"
      className="nav-link max-xl:hidden"
      title="Change the menu size"
      onClick={() => {
        const { dataset } = document.documentElement;
        const small = dataset.menu !== "small";
        if (small) dataset.menu = "small";
        else delete dataset.menu;
        try {
          localStorage.setItem("menu", small ? "small" : "full");
        } catch {}
      }}
    >
      <Icon name="collapse" className="size-[1.375rem]" />
      <span className="hidden wide:inline">Collapse menu</span>
      <span className="wide:hidden">Expand</span>
    </button>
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
