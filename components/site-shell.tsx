import Link from "next/link";
import { SiteNav } from "./site-nav";

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only bg-yellow px-4 py-3 font-semibold focus:not-sr-only focus:absolute focus:z-10"
      >
        Skip to content
      </a>
      <header className="shell flex flex-wrap items-center justify-between gap-x-6 py-4">
        <Link href="/" className="flex min-h-11 items-center text-xl font-extrabold tracking-tight">
          <span aria-hidden className="flex">
            <span className="bg-yellow pl-1">Gen</span>
            <span className="bg-lilac">AI</span>
            <span className="bg-mint pr-1 whitespace-pre"> Club</span>
          </span>
          <span className="sr-only">GenAI Club home</span>
        </Link>
        <SiteNav />
      </header>
      <main id="main" className="flex-1">
        {children}
      </main>
      <footer className="mt-24 bg-surface">
        <div className="shell flex flex-wrap justify-between gap-4 py-8 text-muted">
          <p>A student club for people who build with generative AI.</p>
          <Link href="/admin" className="underline underline-offset-4 hover:text-ink">
            Admin sign in
          </Link>
        </div>
      </footer>
    </>
  );
}
