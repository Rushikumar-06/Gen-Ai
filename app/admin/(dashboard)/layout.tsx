import type { Metadata } from "next";
import Link from "next/link";
import { logOut } from "@/app/(gate)/actions";
import { Brand } from "@/components/brand";
import { Icon } from "@/components/icon";
import { AccountCard, BottomNav, CollapseMenu, SideNav } from "@/components/site-nav";
import { SkipLink } from "@/components/site-shell";
import { ThemeToggle } from "@/components/theme-toggle";
import { Toasts } from "@/components/toasts";
import { isSuper, kindsOf, managesPeople, roleLabel } from "@/lib/access";
import { requireAdmin } from "@/lib/admin";
import { KIND_LABELS } from "@/lib/content";
import { countReported } from "@/lib/discussions";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/queries";
import { countWaiting } from "@/lib/submissions";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const all = isSuper(admin);
  const [settings, waiting, reported, unread] = await Promise.all([
    getSettings(),
    countWaiting(admin),
    countReported(admin),
    all ? prisma.message.count({ where: { readAt: null } }) : 0,
  ]);
  const people = managesPeople(admin);
  const work = [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/submissions", label: "Submissions", count: waiting },
    { href: "/admin/discussions", label: "Discussions", count: reported },
    ...(all ? [{ href: "/admin/inbox", label: "Inbox", count: unread }] : []),
  ];
  const content = [
    ...kindsOf(admin).map((kind) => ({ href: `/admin/${kind}`, label: KIND_LABELS[kind].many })),
    { href: "/admin/images", label: "Images" },
  ];
  const members = [
    ...(people ? [{ href: "/admin/students", label: "Students" }] : []),
    ...(people && admin.canInvite ? [{ href: "/admin/people", label: "Staff" }] : []),
  ];
  const site = all
    ? [
        { href: "/admin/branches", label: "Branches" },
        { href: "/admin/categories", label: "Categories" },
        { href: "/admin/settings", label: "Settings" },
        { href: "/admin/activity", label: "Activity" },
      ]
    : [];
  const groups = [
    { links: work },
    { title: "Content", links: content },
    ...(members.length > 0 ? [{ title: "People", links: members }] : []),
    ...(all ? [{ title: "Site", links: site }] : []),
  ];
  const tabs = [work[0], { ...work[1], label: "Review" }, content.find(({ href }) => href === "/admin/events") ?? content[0], work[2]];
  const name = `${settings.name} admin`;
  return (
    <>
      <SkipLink />
      <div className="frame">
        <header className="topbar">
          <Brand href="/admin" name={name} logoUrl={settings.logoUrl} />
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
            name={name}
            logoUrl={settings.logoUrl}
            hideName
            className="mb-3 justify-center wide:justify-start wide:px-2"
          />
          <SideNav groups={groups} />
          <div className="sidebar-foot">
            <AccountCard
              href="/admin/account"
              account={{
                name: admin.name,
                place: admin.branch?.name ?? roleLabel(admin.role),
                color: admin.branch?.color,
              }}
            />
            <div className="nav-tools">
              <Link href="/" className="nav-link" title="View the site">
                <Icon name="external" className="size-5" />
                <span>View site</span>
              </Link>
              <ThemeToggle className="nav-link" label />
              <form action={logOut} className="contents">
                <button className="nav-link" title="Sign out">
                  <Icon name="exit" className="size-5" />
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
        <BottomNav tabs={tabs} rest={[...work, ...content, ...members, ...site].filter(({ href }) => !tabs.some((tab) => tab.href === href))}>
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
      <Toasts />
    </>
  );
}
