import type { Metadata } from "next";
import Link from "next/link";
import { Toaster } from "sonner";
import { Avatar } from "@/components/avatar";
import { Brand } from "@/components/brand";
import { Icon } from "@/components/icon";
import { BottomNav, CollapseMenu, SideNav } from "@/components/site-nav";
import { SkipLink } from "@/components/site-shell";
import { ThemeToggle } from "@/components/theme-toggle";
import { requireAdmin } from "@/lib/admin";
import { KIND_LABELS, KINDS } from "@/lib/content";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/queries";
import { logOut } from "../actions";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const [settings, unread] = await Promise.all([getSettings(), prisma.message.count({ where: { readAt: null } })]);
  const owner = admin.role === "OWNER";
  const dashboard = { href: "/admin", label: "Dashboard" };
  const inbox = { href: "/admin/inbox", label: "Inbox", count: unread };
  const content = [
    ...KINDS.map((kind) => ({ href: `/admin/${kind}`, label: KIND_LABELS[kind].many })),
    { href: "/admin/images", label: "Images" },
    ...(owner ? [{ href: "/admin/categories", label: "Categories" }] : []),
  ];
  const site = owner
    ? [
        { href: "/admin/settings", label: "Settings" },
        { href: "/admin/people", label: "People" },
        { href: "/admin/activity", label: "Activity" },
      ]
    : [];
  const groups = [
    { links: [dashboard] },
    { title: "Content", links: content },
    { title: "Messages", links: [inbox] },
    ...(owner ? [{ title: "Site", links: site }] : []),
  ];
  const tabs = ["/admin/articles", "/admin/events"].flatMap((href) => content.filter((link) => link.href === href));
  const links = [dashboard, ...tabs, inbox, ...content.filter((link) => !tabs.includes(link)), ...site];
  return (
    <>
      <SkipLink />
      <div className="frame">
        <header className="topbar">
          <Brand href="/admin" name={`${settings.name} admin`} logoUrl={settings.logoUrl} />
          <div className="flex">
            <Link href="/" className="icon-button">
              <Icon name="external" />
              <span className="sr-only">View the site</span>
            </Link>
            <ThemeToggle />
          </div>
        </header>
        <header className="sidebar">
          <Brand
            href="/admin"
            name={`${settings.name} admin`}
            logoUrl={settings.logoUrl}
            hideName
            className="mb-4 justify-center wide:justify-start wide:px-2"
          />
          <SideNav groups={groups} />
          <div className="sticky -bottom-3 mt-auto -mb-3 grid gap-0.5 bg-navy pt-3 pb-3">
            <Link href="/admin/account" className="nav-link">
              <Avatar name={admin.name} size={26} />
              <span className="max-w-full truncate">
                <span className="hidden wide:inline">{admin.name}</span>
                <span className="wide:hidden">Account</span>
              </span>
            </Link>
            <div className="nav-tools">
              <Link href="/" className="nav-link" title="View site">
                <Icon name="external" className="size-[1.375rem]" />
                <span>View site</span>
              </Link>
              <ThemeToggle className="nav-link" label />
              <form action={logOut} className="contents">
                <button className="nav-link" title="Sign out">
                  <Icon name="exit" className="size-[1.375rem]" />
                  <span>Sign out</span>
                </button>
              </form>
              <CollapseMenu />
            </div>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="content outline-none">
          {children}
        </main>
        <BottomNav links={links}>
          <div className="mt-4 flex items-center gap-6">
            <Link href="/admin/account" className="text-button">
              Account
            </Link>
            <form action={logOut}>
              <button className="text-button">Sign out</button>
            </form>
          </div>
        </BottomNav>
      </div>
      <Toaster position="top-center" theme="system" richColors closeButton />
    </>
  );
}
