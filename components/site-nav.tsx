"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useRef } from "react";
import { Avatar } from "./avatar";
import { Icon, iconFor } from "./icon";
import { Mark } from "./mark";

export type NavItem = { href: string; label: string; count?: number };
export type NavGroup = { title?: string; links: NavItem[] };
export type Account = { name: string; place: string; color?: string } | null;

function useActive() {
  const path = usePathname();
  return (href: string) => path === href || (href !== "/" && href !== "/admin" && path.startsWith(`${href}/`));
}

function Count({ value, className }: { value?: number; className: string }) {
  if (!value) return null;
  return (
    <span className={`min-w-5 rounded-full bg-primary px-1.5 text-center text-xs leading-5 font-semibold text-white ${className}`}>
      {value > 99 ? "99+" : value}
      <span className="sr-only"> new</span>
    </span>
  );
}

export function SideNav({ groups }: { groups: NavGroup[] }) {
  const active = useActive();
  const path = usePathname();
  const long = groups.flatMap(({ links }) => links).length > 12;

  return (
    <nav aria-label="Main" className={`nav-list ${long ? "nav-long" : ""}`}>
      <Mark on={path} />
      {groups.map(({ title, links }, i) => (
        <Fragment key={title ?? i}>
          {title && <h2 className="nav-title px-3 text-sm text-muted">{title}</h2>}
          <ul className={`grid gap-0.5 ${title ? "nav-group" : ""}`}>
            {links.map(({ href, label, count }) => (
              <li key={href + label}>
                <Link href={href} className="nav-link" aria-current={active(href) ? "page" : undefined}>
                  <Icon name={iconFor(href)} className="size-5" />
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

export function AccountCard({ account, href = "/account" }: { account: NonNullable<Account>; href?: string }) {
  const active = useActive();
  return (
    <Link href={href} className="account" aria-current={active(href) ? "page" : undefined}>
      <Avatar name={account.name} color={account.color} size={34} />
      <span className="min-w-0 max-w-full max-wide:hidden">
        <span className="block truncate font-semibold">{account.name}</span>
        <span className="block truncate text-sm text-muted">{account.place}</span>
      </span>
      <span className="wide:hidden">Account</span>
    </Link>
  );
}

export function TopAccount({ account }: { account: Account }) {
  const active = useActive();
  const link = account ? "/account" : "/sign-in";
  return (
    <Link href={link} className="icon-button" aria-current={active(link) ? "page" : undefined}>
      {account ? <Avatar name={account.name} color={account.color} size={32} /> : <Icon name="person" />}
      <span className="sr-only">{account ? "Your account" : "Sign in"}</span>
    </Link>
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
      <Icon name="collapse" className="size-5" />
      <span className="hidden wide:inline">Collapse menu</span>
      <span className="wide:hidden">Expand</span>
    </button>
  );
}

export function BottomNav({
  tabs,
  rest,
  children,
}: {
  tabs: NavItem[];
  rest: NavItem[];
  children: React.ReactNode;
}) {
  const active = useActive();
  const path = usePathname();
  const sheet = useRef<HTMLDialogElement>(null);
  const waiting = rest.reduce((sum, { count = 0 }) => sum + count, 0);

  useEffect(() => sheet.current?.close(), [path]);

  return (
    <>
      <nav aria-label="Main" className="bottombar">
        {tabs.map(({ href, label, count }) => (
          <Link key={href + label} href={href} className="tab relative" aria-current={active(href) ? "page" : undefined}>
            <Icon name={iconFor(href)} className="size-5" />
            <span>{label}</span>
            <Count value={count} className="absolute top-0.5 right-[max(0px,calc(50%-2rem))]" />
          </Link>
        ))}
        <button type="button" className="tab relative" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
          <Icon name="menu" className="size-5" />
          <span>More</span>
          <Count value={waiting} className="absolute top-0.5 right-[max(0px,calc(50%-2rem))]" />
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
          {rest.map(({ href, label, count }) => (
            <li key={href + label}>
              <Link
                href={href}
                aria-current={active(href) ? "page" : undefined}
                className="flex min-h-12 items-center gap-3 border-b text-lg font-semibold aria-[current]:text-accent"
              >
                <Icon name={iconFor(href)} />
                {label}
                <Count value={count} className="ml-auto" />
              </Link>
            </li>
          ))}
        </ul>
        {children}
      </dialog>
    </>
  );
}
