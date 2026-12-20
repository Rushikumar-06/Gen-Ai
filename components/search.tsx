"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { SearchResult } from "@/lib/queries";
import { Icon } from "./icon";

const open = () => {
  const dialog = document.getElementById("finder") as HTMLDialogElement | null;
  if (dialog && !dialog.open) dialog.showModal();
};

export function SearchButton({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <a
      href="/search"
      className={className}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        open();
      }}
    >
      {children}
    </a>
  );
}

export function SearchDialog() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ query: string; results: SearchResult[] | null }>({ query: "", results: [] });
  const term = query.trim();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = (event.target as Element).closest?.("input, textarea, select, [contenteditable]");
      if (((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") || (event.key === "/" && !typing)) {
        event.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: controller.signal });
        setFound({ query: term, results: response.ok ? await response.json() : null });
      } catch {
        if (!controller.signal.aborted) setFound({ query: term, results: null });
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term]);

  const ready = term.length >= 2 && found.query === term;

  return (
    <dialog
      ref={dialog}
      id="finder"
      className="finder"
      aria-label="Search the site"
      onClick={(event) => {
        if (event.target === event.currentTarget || (event.target as Element).closest("a")) dialog.current?.close();
      }}
    >
      <form
        role="search"
        className="flex items-center gap-2 border-b p-2 pl-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!term) return;
          dialog.current?.close();
          router.push(`/search?q=${encodeURIComponent(term)}`);
        }}
      >
        <Icon name="search" className="size-5 text-muted" />
        <label htmlFor="finder-q" className="sr-only">
          Search the site
        </label>
        <input
          id="finder-q"
          type="search"
          autoComplete="off"
          value={query}
          maxLength={100}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            dialog.current?.close();
          }}
          placeholder="Search articles, events and projects"
          className="min-h-11 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
        />
        <button type="button" className="icon-button" onClick={() => dialog.current?.close()}>
          <Icon name="close" />
          <span className="sr-only">Close search</span>
        </button>
      </form>
      <div className="p-2" aria-live="polite">
        {term.length < 2 && <p className="px-3 py-4 text-muted">Type at least two letters.</p>}
        {term.length >= 2 && !ready && <p className="px-3 py-4 text-muted">Searching</p>}
        {ready && !found.results && <p className="px-3 py-4">Search isn&rsquo;t working right now. Try again.</p>}
        {ready && found.results?.length === 0 && <p className="px-3 py-4">Nothing matches “{term}”.</p>}
        {ready && found.results && found.results.length > 0 && (
          <ul>
            {found.results.map((result) => (
              <li key={result.kind + result.href + result.title}>
                <Link
                  href={result.href}
                  className="flex min-h-13 items-center justify-between gap-4 rounded-lg px-3 py-2 hover:bg-sunken focus-visible:outline-offset-0"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{result.title}</span>
                    <span className="block truncate text-[0.9375rem] text-muted">{result.detail}</span>
                  </span>
                  <span className="shrink-0 text-[0.9375rem] text-muted">{result.kind}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  );
}
