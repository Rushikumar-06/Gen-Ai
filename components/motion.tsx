"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useSearchParams } from "next/navigation";
import { useRef } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);
gsap.config({ nullTargetWarn: false });

export { gsap, ScrollTrigger, useGSAP };
export const MOVING = "screen and (prefers-reduced-motion: no-preference)";

const isBelow = (target: Element) => target.getBoundingClientRect().top > window.innerHeight * 0.92;
const onArrival = (trigger: Element) => ({ trigger, start: "top 92%", once: true });

function riseByLine(target: Element, vars: gsap.TweenVars) {
  SplitText.create(target, {
    type: "lines",
    mask: "lines",
    linesClass: "line",
    autoSplit: true,
    aria: "none",
    onSplit: (split) =>
      gsap.from(split.lines, {
        yPercent: 125,
        duration: 1.1,
        ease: "power4.out",
        stagger: 0.1,
        ...vars,
        onComplete: () => split.revert(),
      }),
  });
}

function enter(target: HTMLElement, i: number) {
  const timing = { delay: i * 0.14, ...(isBelow(target) && { scrollTrigger: onArrival(target) }) };
  gsap.set(target, { visibility: "visible" });
  if (target.matches("h1, p")) return riseByLine(target, timing);
  if (target.dataset.enter !== "card") {
    gsap.fromTo(
      target,
      { yPercent: 100, clipPath: "inset(0% 0% 100% 0%)" },
      { yPercent: 0, clipPath: "inset(0% 0% 0% 0%)", duration: 0.9, ease: "power4.out", clearProps: "transform,clipPath", ...timing },
    );
    return;
  }
  gsap.fromTo(
    target,
    { y: 110, clipPath: "inset(100% -80px 0px -80px)" },
    { y: 0, clipPath: "inset(-10% -80px -110px -80px)", duration: 1.3, ease: "expo.out", clearProps: "transform,clipPath", ...timing },
  );
  gsap.fromTo(
    target.querySelectorAll(".zoom"),
    { scale: 1.3, transition: "none" },
    { scale: 1, duration: 1.7, ease: "power3.out", clearProps: "transform,transition", ...timing },
  );
}

function arrive(items: HTMLElement[]) {
  const covers = (list: Element[]) => list.flatMap((item) => [...item.querySelectorAll(".cover")]);
  const photos = (list: Element[]) => list.flatMap((item) => [...item.querySelectorAll(".zoom")]);
  if (!items.length) return;
  gsap.set(items, { y: 64 });
  gsap.set(covers(items), { clipPath: "inset(88% 0% 0% 0% round 14px)" });
  gsap.set(photos(items), { scale: 1.25, transition: "none" });
  ScrollTrigger.batch(items, {
    start: "top 96%",
    once: true,
    onEnter: (batch) => {
      const shared = { stagger: 0.09, overwrite: true };
      gsap.to(batch, { y: 0, duration: 1, ease: "power3.out", clearProps: "transform", ...shared });
      gsap.to(covers(batch), {
        clipPath: "inset(0% 0% 0% 0% round 14px)",
        duration: 1.1,
        ease: "expo.out",
        clearProps: "clipPath",
        ...shared,
      });
      gsap.to(photos(batch), {
        scale: 1,
        duration: 1.5,
        ease: "power3.out",
        clearProps: "transform,transition",
        ...shared,
      });
    },
  });
}

export function Motion({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const query = useSearchParams().toString();
  const shown = useRef(query);

  useGSAP(
    (_, contextSafe) => {
      const find = gsap.utils.selector(box);
      gsap.matchMedia().add(MOVING, () => {
        find<HTMLElement>("[data-enter]").forEach(enter);
        const wave = document.querySelector(".wave");
        if (wave)
          gsap.fromTo(
            wave,
            { scaleY: 0.15, transformOrigin: "50% 100%" },
            { scaleY: 1, ease: "none", scrollTrigger: { trigger: wave, start: "top bottom", end: "bottom bottom", scrub: 0.8 } },
          );
      });
      const refresh = gsap.delayedCall(0.2, () => ScrollTrigger.refresh(true)).pause();
      const watcher = new ResizeObserver(contextSafe!(() => refresh.restart(true)));
      if (box.current) watcher.observe(box.current);
      return () => watcher.disconnect();
    },
    { scope: box },
  );

  useGSAP(
    () => {
      const changed = shown.current !== query;
      shown.current = query;
      const find = gsap.utils.selector(box);
      gsap.matchMedia().add(MOVING, () => {
        const sections = find<HTMLElement>(".section").filter(isBelow);
        const titles = find<HTMLElement>(".section h2.title").filter(isBelow);
        const items = find<HTMLElement>(".rise > *, .card, .list").filter((item) => changed || isBelow(item));
        for (const section of sections)
          gsap.fromTo(
            section,
            { "--turn": -180, "--grow": 0 },
            { "--turn": 0, "--grow": 1, duration: 1.1, ease: "power3.out", scrollTrigger: onArrival(section) },
          );
        for (const title of titles) riseByLine(title, { scrollTrigger: onArrival(title) });
        arrive(items);
      });
    },
    { scope: box, dependencies: [query], revertOnUpdate: true },
  );

  return <div ref={box}>{children}</div>;
}
