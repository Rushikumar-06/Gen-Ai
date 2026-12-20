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
    const watcher = new ResizeObserver(place);
    if (list) watcher.observe(list);
    return () => watcher.disconnect();
  }, [on]);

  return <span ref={mark} aria-hidden className={`mark ${className}`} />;
}
