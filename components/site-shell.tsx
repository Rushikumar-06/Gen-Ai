import Link from "next/link";
import { getSettings } from "@/lib/queries";
import { SiteNav } from "./site-nav";

export async function SiteShell({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <>
      <a
        href="#main"
        className="sr-only bg-yellow px-4 py-3 font-semibold focus:not-sr-only focus:absolute focus:z-10"
      >
        Skip to content
      </a>
      {settings.announcementOn && (
        <p className="bg-ink px-5 py-2.5 text-center font-semibold text-white">
          {settings.announcementHref ? (
            <Link href={settings.announcementHref} className="underline underline-offset-4">
              {settings.announcementText}
            </Link>
          ) : (
            settings.announcementText
          )}
        </p>
      )}
      <header className="shell flex flex-wrap items-center justify-between gap-x-6 py-4">
        <Link href="/" className="flex min-h-11 items-center text-xl font-extrabold tracking-tight">
          {settings.name}
          <span className="sr-only"> home</span>
        </Link>
        <SiteNav links={settings.menu.filter((link) => link.visible)} />
      </header>
      <main id="main" className="flex-1">
        {children}
      </main>
      <footer className="mt-24 bg-surface">
        <div className="shell flex flex-wrap justify-between gap-4 py-8 text-muted">
          <p>{settings.footerText}</p>
          <Link href="/admin" className="underline underline-offset-4 hover:text-ink">
            Admin sign in
          </Link>
        </div>
      </footer>
    </>
  );
}
