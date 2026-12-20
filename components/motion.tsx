"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { usePathname, useSearchParams } from "next/navigation";
import { useRef } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);
gsap.config({ nullTargetWarn: false });

export { gsap, ScrollTrigger, useGSAP };
export const MOVING = "screen and (prefers-reduced-motion: no-preference)";

const ITEMS = ".rise > *, .card, .list, .article > :is(pre, blockquote, table), .article > p:has(> img)";
const TITLES = ".section h2.title, .article > h2";
const BREAKS = /(?<=\s|[–—-](?=\p{L}))/u;
const PARTS: { find: string; from: gsap.TweenVars; to: gsap.TweenVars }[] = [
  {
    find: ".cover, :scope > img",
    from: { clipPath: "inset(88% 0% 0% 0% round 14px)" },
    to: { clipPath: "inset(0% 0% 0% 0% round 14px)", duration: 1.1, ease: "expo.out", clearProps: "clipPath" },
  },
  {
    find: ".zoom",
    from: { scale: 1.25, transition: "none" },
    to: { scale: 1, duration: 1.5, ease: "power3.out", clearProps: "transform,transition" },
  },
  {
    find: ".portrait",
    from: { clipPath: "circle(0% at 50% 50%)" },
    to: { clipPath: "circle(72% at 50% 50%)", duration: 1.1, ease: "power3.out", clearProps: "clipPath" },
  },
  {
    find: ".roll",
    from: { yPercent: 110 },
    to: { yPercent: 0, duration: 1.2, ease: "power4.out", clearProps: "transform" },
  },
  {
    find: ":scope > li",
    from: { overflow: "clip" },
    to: { overflow: "clip", duration: 1.6, stagger: 0, clearProps: "overflow" },
  },
  {
    find: ":scope > li > *",
    from: { y: 72 },
    to: { y: 0, duration: 0.9, ease: "power3.out", stagger: 0.03, clearProps: "transform" },
  },
];

const isBelow = (target: Element) => target.getBoundingClientRect().top > window.innerHeight * 0.92;
const onArrival = (trigger: Element) => ({ trigger, start: "top 92%", once: true });

function riseByLine(target: Element, vars: gsap.TweenVars) {
  SplitText.create(target, {
    type: "lines",
    mask: "lines",
    linesClass: "line",
    wordDelimiter: BREAKS,
    autoSplit: true,
    aria: "none",
    onSplit: (split) =>
      gsap.from(split.lines, {
        yPercent: 125,
        rotation: target.matches("h1, h2") ? 3 : 0,
        transformOrigin: "0% 100%",
        duration: 1.1,
        ease: "power4.out",
        stagger: 0.1,
        ...vars,
        onComplete: () => split.revert(),
      }),
  });
}

function enter(target: HTMLElement, i: number) {
  const timing = { delay: i * 0.12, ...(isBelow(target) && { scrollTrigger: onArrival(target) }) };
  gsap.set(target, { visibility: "visible" });
  if (target.dataset.enter === "lines") return riseByLine(target, timing);
  if (target.dataset.enter === "block") {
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
    { y: 0, clipPath: "inset(-10% -80px -110px -80px)", duration: 1.3, ease: "expo.out", clearProps: "clipPath", ...timing },
  );
  gsap.fromTo(
    target.querySelectorAll(".zoom"),
    { scale: 1.3, transition: "none" },
    { scale: 1, duration: 1.7, ease: "power3.out", clearProps: "transform,transition", ...timing },
  );
}

function tilt(card: HTMLElement) {
  const glide = { duration: 0.7, ease: "power3.out" };
  gsap.set(card, { transformPerspective: 1100 });
  const turnX = gsap.quickTo(card, "rotationX", glide);
  const turnY = gsap.quickTo(card, "rotationY", glide);
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const { left, top, width, height } = card.getBoundingClientRect();
    turnX((0.5 - (event.clientY - top) / height) * 5);
    turnY(((event.clientX - left) / width - 0.5) * 7);
  };
  const onLeave = () => {
    turnX(0);
    turnY(0);
  };
  card.addEventListener("pointermove", onMove);
  card.addEventListener("pointerleave", onLeave);
  return () => {
    card.removeEventListener("pointermove", onMove);
    card.removeEventListener("pointerleave", onLeave);
  };
}

function hop(event: PointerEvent) {
  const target = event.target as Element;
  const area = target.closest(".group") ?? target.closest("a");
  const title = area?.querySelector(".hop") ?? target.closest(".hop");
  if (!title || area?.contains(event.relatedTarget as Node) || title.querySelector(".word, .line")) return;
  const split = SplitText.create(title, {
    type: "words",
    mask: "words",
    wordsClass: "word",
    wordDelimiter: BREAKS,
    aria: "none",
  });
  gsap.to(split.words, {
    yPercent: -160,
    duration: 0.7,
    ease: "power3.out",
    stagger: 0.025,
    onComplete: () => split.revert(),
  });
}

function arrive(items: Element[]) {
  const within = (list: Element[], find: string) => list.flatMap((item) => [...item.querySelectorAll(find)]);
  if (!items.length) return;
  gsap.set(items, { y: 64, animation: "none" });
  for (const { find, from } of PARTS) gsap.set(within(items, find), from);
  ScrollTrigger.batch(items, {
    start: "top 96%",
    once: true,
    onEnter: (batch) => {
      const shared = { stagger: 0.09, overwrite: true };
      gsap.to(batch, { y: 0, duration: 1, ease: "power3.out", clearProps: "transform", ...shared });
      for (const { find, to } of PARTS) gsap.to(within(batch, find), { ...shared, ...to });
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
      const media = gsap.matchMedia();
      media.add(MOVING, () => {
        find<HTMLElement>("[data-enter]").forEach(enter);
        for (const photo of find<HTMLElement>(".drift"))
          gsap.fromTo(
            photo,
            { yPercent: 0 },
            {
              yPercent: 5.5,
              ease: "none",
              scrollTrigger: { trigger: photo.parentElement, start: "clamp(top bottom)", end: "bottom top", scrub: true },
            },
          );
        gsap.fromTo(
          find(".progress"),
          { scaleX: 0 },
          { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } },
        );
      });
      media.add(`${MOVING} and (min-width: 64rem) and (hover: hover)`, () => {
        const stops = find<HTMLElement>("[data-enter=card]").map((card) => {
          gsap.fromTo(
            card,
            { yPercent: 0 },
            {
              yPercent: 12,
              ease: "none",
              scrollTrigger: { trigger: card.parentElement, start: "top top", end: "bottom top", scrub: true },
            },
          );
          return tilt(card);
        });
        return () => stops.forEach((stop) => stop());
      });
      media.add(`${MOVING} and (hover: hover)`, () => {
        const onOver = contextSafe!(hop);
        const area = box.current;
        area?.addEventListener("pointerover", onOver);
        return () => area?.removeEventListener("pointerover", onOver);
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
        const titles = find<HTMLElement>(TITLES).filter(isBelow);
        const items = find<HTMLElement>(ITEMS).filter((item) => changed || isBelow(item));
        for (const section of sections)
          gsap.fromTo(
            section,
            { "--turn": -180, "--grow": 0 },
            { "--turn": 0, "--grow": 1, duration: 1.2, ease: "power3.out", scrollTrigger: onArrival(section) },
          );
        for (const title of titles) riseByLine(title, { scrollTrigger: onArrival(title) });
        arrive(items);
      });
    },
    { scope: box, dependencies: [query], revertOnUpdate: true },
  );

  return <div ref={box}>{children}</div>;
}

export function Wave() {
  const wave = useRef<HTMLDivElement>(null);
  const path = usePathname();

  useGSAP(
    () => {
      gsap.matchMedia().add(MOVING, () => {
        gsap.fromTo(
          wave.current,
          { scaleY: 0.15, transformOrigin: "50% 100%" },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: { trigger: wave.current, start: "top bottom", end: "bottom bottom", scrub: 0.8 },
          },
        );
      });
    },
    { dependencies: [path], revertOnUpdate: true },
  );

  return <div ref={wave} aria-hidden className="wave" />;
}
