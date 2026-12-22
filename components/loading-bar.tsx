"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

const here = () => window.location.pathname + window.location.search;

function Bar() {
  const path = usePathname();
  const query = useSearchParams().toString();
  const page = query ? `${path}?${query}` : path;
  const [from, setFrom] = useState<string | null>(null);

  useEffect(() => {
    let timer = 0;
    const start = (url: URL) => {
      if (url.origin !== window.location.origin || url.pathname + url.search === here() || /\.\w+$/.test(url.pathname))
        return;
      setFrom(here());
      clearTimeout(timer);
      timer = window.setTimeout(() => setFrom(null), 10_000);
    };
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.<HTMLAnchorElement>("a[href]");
      const plain = !(event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
      if (!link || !plain || link.target || link.hasAttribute("download") || link.getAttribute("href") === "/search")
        return;
      link.closest<HTMLElement>("[popover]")?.hidePopover?.();
      start(new URL(link.href));
    };
    const onSubmit = (event: SubmitEvent) => {
      const form = event.target as HTMLFormElement;
      if (form.getAttribute("role") !== "search") return;
      const url = new URL(form.getAttribute("action") ?? "/search", window.location.href);
      url.search = new URLSearchParams(new FormData(form) as unknown as Record<string, string>).toString();
      start(url);
    };
    const onMove = ({ target, clientX, clientY }: PointerEvent) => {
      const box = (target as Element).closest?.<HTMLElement>(".panel, .list, .floating, .head");
      if (!box) return;
      const { left, top } = box.getBoundingClientRect();
      box.style.setProperty("--x", `${clientX - left}px`);
      box.style.setProperty("--y", `${clientY - top}px`);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
    };
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
  }, []);

  return <div aria-hidden className="loading-bar" data-on={from !== null && from === page ? "" : undefined} />;
}

export function LoadingBar() {
  return (
    <Suspense>
      <Bar />
    </Suspense>
  );
}
