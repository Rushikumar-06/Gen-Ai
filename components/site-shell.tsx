import Image from "next/image";
import Link from "next/link";
import { SOCIALS } from "@/lib/content";
import { getSettings } from "@/lib/queries";
import { Icon } from "./icon";
import { SearchButton, SearchDialog } from "./search";
import { BottomNav, SideNav } from "./site-nav";
import { ThemeToggle } from "./theme-toggle";

function Mark({ name, logoUrl }: { name: string; logoUrl: string }) {
  if (logoUrl)
    return <Image src={logoUrl} alt="" width={180} height={44} className="h-9 w-auto max-w-40 object-contain" />;
  return (
    <span className="title text-xl whitespace-nowrap">
      {name}
      <span aria-hidden className="caret" />
    </span>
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
      <a
        href="#main"
        className="sr-only bg-accent px-4 py-3 font-semibold text-bg focus:not-sr-only focus:fixed focus:z-40"
      >
        Skip to content
      </a>
      {settings.announcementOn && (
        <p className="bg-accent px-5 py-2.5 text-center font-semibold text-bg">
          {settings.announcementHref ? (
            <Link href={settings.announcementHref} className="underline underline-offset-4 outline-bg">
              {settings.announcementText}
            </Link>
          ) : (
            settings.announcementText
          )}
        </p>
      )}
      <div className="frame">
        <header className="topbar">
          <Link href="/" className="flex min-h-11 min-w-0 items-center overflow-hidden">
            <Mark name={settings.name} logoUrl={settings.logoUrl} />
            <span className="sr-only">{settings.logoUrl ? settings.name : ""} home</span>
          </Link>
          <div className="flex">
            <SearchButton className="icon-button">
              <Icon name="search" className="size-[1.375rem]" />
              <span className="sr-only">Search</span>
            </SearchButton>
            <ThemeToggle />
          </div>
        </header>
        <header className="sidebar">
          <Link href="/" className="mb-4 flex min-h-11 items-center justify-center rounded-lg xl:justify-start xl:px-3">
            <span className="wide">
              <Mark name={settings.name} logoUrl={settings.logoUrl} />
            </span>
            <span className="narrow title text-2xl" aria-hidden>
              {settings.logoUrl ? (
                <Image src={settings.logoUrl} alt="" width={56} height={44} className="h-9 w-auto object-contain" />
              ) : (
                <>
                  {[...settings.name][0]}
                  <span className="caret" />
                </>
              )}
            </span>
            <span className="sr-only">{settings.name} home</span>
          </Link>
          <SearchButton className="nav-link mb-1">
            <Icon name="search" className="size-[1.375rem]" />
            <span>Search</span>
            <kbd className="wide ml-auto rounded-md border px-1.5 font-sans text-sm font-medium">/</kbd>
          </SearchButton>
          <SideNav links={links} />
          <div className="mt-auto pt-4">
            <ThemeToggle className="nav-link w-full" label="Theme" />
          </div>
        </header>
        <div className="content">
          <main id="main" tabIndex={-1} className="outline-none">
            {children}
          </main>
          <footer className="mt-20 flex flex-wrap items-start justify-between gap-x-10 gap-y-4 border-t pt-6 text-muted">
            <p className="max-w-sm">{settings.footerText}</p>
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
