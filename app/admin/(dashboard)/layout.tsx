import type { Metadata } from "next";
import Link from "next/link";
import { Toaster } from "sonner";
import { Avatar } from "@/components/avatar";
import { Icon } from "@/components/icon";
import { BottomNav, SideNav } from "@/components/site-nav";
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
  const [articles, updates, events, ...others] = KINDS.map((kind) => ({
    href: `/admin/${kind}`,
    label: KIND_LABELS[kind].many,
  }));
  const links = [
    { href: "/admin", label: "Dashboard" },
    events,
    { href: "/admin/inbox", label: "Inbox", count: unread },
    articles,
    updates,
    ...others,
    { href: "/admin/images", label: "Images" },
    ...(admin.role === "OWNER"
      ? [
          { href: "/admin/categories", label: "Categories" },
          { href: "/admin/settings", label: "Settings" },
          { href: "/admin/people", label: "People" },
          { href: "/admin/activity", label: "Activity" },
        ]
      : []),
  ];
  const signOut = (
    <form action={logOut}>
      <button className="nav-link w-full">
        <Icon name="exit" className="size-[1.375rem]" />
        <span>Sign out</span>
      </button>
    </form>
  );

  return (
    <>
      <a
        href="#main"
        className="sr-only bg-accent px-4 py-3 font-semibold text-bg focus:not-sr-only focus:fixed focus:z-40"
      >
        Skip to content
      </a>
      <div className="frame">
        <header className="topbar">
          <Link href="/admin" className="title flex min-h-11 items-center text-xl">
            {settings.name} admin
          </Link>
          <div className="flex">
            <Link href="/" className="icon-button">
              <Icon name="external" />
              <span className="sr-only">View the site</span>
            </Link>
            <ThemeToggle />
          </div>
        </header>
        <header className="sidebar">
          <Link
            href="/admin/account"
            className="mb-3 flex min-h-11 items-center justify-center gap-3 rounded-lg p-1 hover:bg-sunken xl:justify-start xl:p-2"
          >
            <Avatar name={admin.name} size={40} />
            <span className="min-w-0 leading-tight max-xl:sr-only">
              <span className="block truncate font-semibold">{admin.name}</span>
              <span className="text-[0.9375rem] text-muted">{admin.role === "OWNER" ? "Owner" : "Editor"}, account</span>
            </span>
          </Link>
          <SideNav links={links} />
          <div className="mt-auto grid gap-1 pt-4">
            <Link href="/" className="nav-link">
              <Icon name="external" className="size-[1.375rem]" />
              <span>View site</span>
            </Link>
            <ThemeToggle className="nav-link w-full" label="Theme" />
            {signOut}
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
