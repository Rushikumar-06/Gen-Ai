import Link from "next/link";
import { SOCIALS } from "@/lib/content";
import { getSettings } from "@/lib/queries";
import { Brand } from "./brand";
import { Icon } from "./icon";
import { SearchButton, SearchDialog } from "./search";
import { BottomNav, CollapseMenu, SideNav } from "./site-nav";
import { ThemeToggle } from "./theme-toggle";

export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only bg-coral px-4 py-3 font-semibold text-[#2b0d00] focus:not-sr-only focus:fixed focus:z-40"
    >
      Skip to content
    </a>
  );
}

export async function SiteShell({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  const links = [{ href: "/", label: "Home" }, ...settings.menu.filter((link) => link.visible)];
  const socials = Object.entries(SOCIALS).flatMap(([key, label]) => {
    const href = settings[key as keyof typeof SOCIALS];
    return href ? [{ href, label }] : [];
  });
  const more = [
    { href: "/contact", label: "Contact" },
    ...(settings.privacy ? [{ href: "/privacy", label: "Privacy" }] : []),
    { href: "/feed.xml", label: "RSS" },
    ...socials,
  ].filter(({ href }) => !links.some((link) => link.href === href));

  return (
    <>
      <SkipLink />
      {settings.announcementOn && (
        <p className="bg-coral px-5 py-2.5 text-center font-semibold text-[#2b0d00]">
          {settings.announcementHref ? (
            <Link href={settings.announcementHref} className="underline underline-offset-4 outline-[#2b0d00]">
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
              <Icon name="search" className="size-[1.375rem]" />
              <span className="sr-only">Search</span>
            </SearchButton>
            <ThemeToggle />
          </div>
        </header>
        <header className="sidebar">
          <Brand
            href="/"
            name={settings.name}
            logoUrl={settings.logoUrl}
            hideName
            className="mb-4 justify-center wide:justify-start wide:px-2"
          />
          <SearchButton className="nav-link mb-2 border border-white/15 bg-white/5">
            <Icon name="search" className="size-[1.375rem]" />
            <span>Search</span>
            <kbd className="ml-auto hidden rounded border border-white/25 px-1.5 font-sans text-sm font-medium wide:block">
              /
            </kbd>
          </SearchButton>
          <SideNav groups={[{ links }]} />
          <div className="mt-auto grid gap-0.5 pt-4">
            <ThemeToggle className="nav-link" label />
            <CollapseMenu />
          </div>
        </header>
        <div className="content">
          <main id="main" tabIndex={-1} className="outline-none">
            {children}
          </main>
          <footer className="mt-16 flex flex-wrap items-center justify-between gap-x-10 gap-y-3 border-t pt-5 text-muted">
            <p className="max-w-xl">{settings.footerText}</p>
            <ul className="flex flex-wrap gap-x-5">
              {[...more, { href: "/admin", label: "Admin" }].map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    prefetch={false}
                    className="inline-flex min-h-11 items-center underline-offset-4 hover:text-ink hover:underline"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </footer>
        </div>
        <BottomNav links={links}>
          <ul className="mt-4 flex flex-wrap gap-x-5">
            {more.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} prefetch={false} className="inline-flex min-h-11 items-center text-muted">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </BottomNav>
      </div>
      <SearchDialog />
    </>
  );
}
