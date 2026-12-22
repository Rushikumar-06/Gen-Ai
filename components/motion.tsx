"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useRef } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);
gsap.config({ nullTargetWarn: false });

export { gsap, ScrollTrigger, useGSAP };
export const MOVING = "screen and (prefers-reduced-motion: no-preference)";

const BREAKS = /(?<=\s|[–—-](?=\p{L}))/u;
const isBelow = (target: Element) => target.getBoundingClientRect().top > window.innerHeight * 0.92;

function hop(event: PointerEvent) {
  const target = event.target as Element;
  const area = target.closest(".group") ?? target.closest("a");
  const title = area?.querySelector(".hop") ?? target.closest(".hop");
  if (!title || area?.contains(event.relatedTarget as Node) || title.querySelector(".word")) return;
  const split = SplitText.create(title, {
    type: "words",
    mask: "words",
    wordsClass: "word",
    wordDelimiter: BREAKS,
    aria: "none",
  });
  gsap.to(split.words, {
    yPercent: -160,
    duration: 0.5,
    ease: "power3.out",
    stagger: 0.018,
    onComplete: () => split.revert(),
  });
}

function arrive(find: (selector: string) => HTMLElement[]) {
  const items = find(".rise > *, .section .rows").filter(isBelow);
  gsap.set(items, { y: 36 });
  ScrollTrigger.batch(items, {
    start: "top 94%",
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, { y: 0, duration: 0.7, ease: "power3.out", stagger: 0.05, overwrite: true, clearProps: "transform" }),
  });
  const strands = find(".strand");
  if (strands.length && isBelow(strands[0]))
    gsap.from(strands, {
      clipPath: "inset(0% 100% 0% 0%)",
      duration: 1,
      ease: "power2.out",
      stagger: 0.05,
      clearProps: "clipPath",
      scrollTrigger: { trigger: strands[0], start: "top 70%", once: true },
    });
}

export function Motion({ children, arrivals = false }: { children: React.ReactNode; arrivals?: boolean }) {
  const box = useRef<HTMLDivElement>(null);

  useGSAP(
    (_, contextSafe) => {
      const find = gsap.utils.selector(box) as (selector: string) => HTMLElement[];
      const media = gsap.matchMedia();
      media.add(MOVING, () => {
        if (arrivals) arrive(find);
        gsap.fromTo(
          find(".progress"),
          { scaleX: 0 },
          { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } },
        );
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

  return <div ref={box}>{children}</div>;
}
