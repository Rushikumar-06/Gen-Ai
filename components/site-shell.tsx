import Link from "next/link";
import { isStaff, roleLabel } from "@/lib/access";
import { COMMUNITY_PAGES, SOCIALS } from "@/lib/content";
import { getPerson } from "@/lib/person";
import { getSettings } from "@/lib/queries";
import { Brand } from "./brand";
import { Icon } from "./icon";
import { SearchButton, SearchDialog } from "./search";
import { AccountCard, BottomNav, CollapseMenu, SideNav, TopAccount, type NavItem } from "./site-nav";
import { ThemeToggle } from "./theme-toggle";
import { Toasts } from "./toasts";

const TABS = ["/", "/events", "/blog", "/discussions"];

export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only rounded-br-lg bg-primary px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:z-40"
    >
      Skip to content
    </a>
  );
}

function FooterLinks({ title, links }: { title: string; links: NavItem[] }) {
  if (links.length === 0) return null;
  return (
    <nav aria-label={title}>
      <h2 className="mb-1 font-semibold">{title}</h2>
      <ul>
        {links.map(({ href, label }) => (
          <li key={href + label}>
            <Link
              href={href}
              prefetch={false}
              className="inline-flex min-h-9 items-center text-muted underline-offset-4 hover:text-ink hover:underline max-md:min-h-11"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export async function SiteShell({ children }: { children: React.ReactNode }) {
  const [settings, person] = await Promise.all([getSettings(), getPerson()]);
  const links = [{ href: "/", label: "Home" }, ...settings.menu.filter((link) => link.visible)];
  const community = links.filter(({ href }) => COMMUNITY_PAGES.includes(href));
  const main = links.filter((link) => !community.includes(link));
  const tabs = TABS.flatMap((href) => links.find((link) => link.href === href) ?? []);
  const socials = Object.entries(SOCIALS).flatMap(([key, label]) => {
    const href = settings[key as keyof typeof SOCIALS];
    return href ? [{ href, label }] : [];
  });
  const club = [
    { href: "/contact", label: "Contact" },
    ...(settings.privacy ? [{ href: "/privacy", label: "Privacy" }] : []),
    { href: "/feed.xml", label: "RSS" },
  ].filter(({ href }) => !links.some((link) => link.href === href));
  const staff = person && isStaff(person) ? [{ href: "/admin", label: "Admin" }] : [];
  const account = person && {
    name: person.name,
    place: person.branch?.name ?? roleLabel(person.role),
    color: person.branch?.color,
  };
  const enter = [
    { href: "/sign-up", label: "Join your branch" },
    { href: "/sign-in", label: "Sign in" },
  ];

  return (
    <>
      <SkipLink />
      {settings.announcementOn && (
        <p className="border-b bg-accent-soft px-5 py-2.5 text-center font-semibold">
          {settings.announcementHref ? (
            <Link href={settings.announcementHref} className="text-accent underline underline-offset-4">
              {settings.announcementText}
            </Link>
          ) : (
            settings.announcementText
          )}
        </p>
      )}
      <div className="frame">
        <header className="topbar">
          <Brand href="/" name={settings.name} logoUrl={settings.logoUrl} />
          <div className="flex">
            <SearchButton className="icon-button">
              <Icon name="search" className="size-5" />
              <span className="sr-only">Search</span>
            </SearchButton>
            <TopAccount account={account} />
          </div>
        </header>
        <header className="sidebar">
          <Brand
            href="/"
            name={settings.name}
            logoUrl={settings.logoUrl}
            hideName
            className="mb-3 justify-center wide:justify-start wide:px-2"
          />
          <SearchButton className="nav-link mb-3 border">
            <Icon name="search" className="size-5" />
            <span>Search</span>
            <kbd className="ml-auto hidden rounded border px-1.5 font-sans text-sm font-medium wide:block">/</kbd>
          </SearchButton>
          <SideNav
            groups={[{ links: main }, ...(community.length > 0 ? [{ title: "Community", links: community }] : [])]}
          />
          <div className="sidebar-foot">
            {account ? (
              <AccountCard account={account} />
            ) : (
              <>
                <Link href="/sign-up" className="button mb-1 max-wide:hidden">
                  Join your branch
                </Link>
                <Link href="/sign-up" className="nav-link wide:hidden">
                  <Icon name="plus" className="size-5" />
                  <span>Join</span>
                </Link>
                <Link href="/sign-in" className="nav-link">
                  <Icon name="person" className="size-5" />
                  <span>Sign in</span>
                </Link>
              </>
            )}
            <div className="nav-tools">
              {staff.length > 0 && (
                <Link href="/admin" className="nav-link" title="Open the admin">
                  <Icon name="settings" className="size-5" />
                  <span>Admin</span>
                </Link>
              )}
              <ThemeToggle className="nav-link" label />
              <CollapseMenu />
            </div>
          </div>
        </header>
        <div className="content">
          <main id="main" tabIndex={-1} className="outline-none">
            {children}
          </main>
          <footer className="footer">
            <div className="max-w-xs">
              <p className="heading text-lg">{settings.name}</p>
              <p className="mt-1.5 text-muted">{settings.footerText}</p>
            </div>
            <FooterLinks title="Read" links={main.slice(1)} />
            <FooterLinks title="Community" links={community} />
            <FooterLinks title="Club" links={[...club, ...(person ? staff : enter)]} />
            <FooterLinks title="Follow" links={socials} />
          </footer>
        </div>
        <BottomNav tabs={tabs} rest={[...links.filter((link) => !tabs.includes(link)), ...(person ? staff : enter)]}>
          <ul className="mt-4 flex flex-wrap items-center gap-x-5">
            {[...club, ...socials].map(({ href, label }) => (
              <li key={href}>
                <Link href={href} prefetch={false} className="inline-flex min-h-11 items-center text-muted">
                  {label}
                </Link>
              </li>
            ))}
            <li className="-mr-3 ml-auto">
              <ThemeToggle />
            </li>
          </ul>
        </BottomNav>
      </div>
      <SearchDialog />
      {person && <Toasts />}
    </>
  );
}
