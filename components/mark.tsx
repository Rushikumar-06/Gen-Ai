"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function Mark({ on, className = "" }: { on: unknown; className?: string }) {
  const mark = useRef<HTMLSpanElement>(null);

  useBeforePaint(() => {
    const list = mark.current?.parentElement;
    const place = () => {
      const target = list?.querySelector<HTMLElement>("[aria-current], [aria-selected=true]");
      if (!mark.current) return;
      if (!target) return mark.current.removeAttribute("data-ready");
      const { style, dataset } = mark.current;
      style.transform = `translate(${target.offsetLeft}px, ${target.offsetTop}px)`;
      style.width = `${target.offsetWidth}px`;
      style.height = `${target.offsetHeight}px`;
      mark.current.getBoundingClientRect();
      dataset.ready = "";
    };
    place();
    const target = list?.querySelector("[aria-current], [aria-selected=true]");
    const area = target?.closest(".sidebar, .tabs");
    if (target && area) {
      const spot = target.getBoundingClientRect();
      const { left, right, top, bottom } = area.getBoundingClientRect();
      const end = area.querySelector(".sidebar-foot")?.getBoundingClientRect().top ?? bottom;
      if (spot.left < left || spot.right > right) area.scrollLeft += spot.left - left - 20;
      if (spot.top < top || spot.bottom > end) area.scrollTop += spot.bottom - end + 24;
    }
    const watcher = new ResizeObserver(place);
    if (list) watcher.observe(list);
    return () => watcher.disconnect();
  }, [on]);

  return <span ref={mark} aria-hidden className={`mark ${className}`} />;
}
