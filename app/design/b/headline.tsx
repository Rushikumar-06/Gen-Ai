"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { links } from "@/lib/attention";

type Point = { x: number; top: number; size: number };

export function Headline({ text }: { text: string }) {
  const words = text.split(/\s+/).filter(Boolean);
  const start = words.reduce((best, word, i) => (word.length > words[best].length ? i : best), 0);
  const [active, setActive] = useState(start);
  const [points, setPoints] = useState<Point[]>([]);
  const ref = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const measure = () => {
      const origin = box.getBoundingClientRect();
      setPoints(
        [...box.querySelectorAll<HTMLElement>("[data-word]")].map((word) => {
          const rect = word.getBoundingClientRect();
          return { x: rect.left - origin.left + rect.width / 2, top: rect.top - origin.top, size: rect.height };
        }),
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    document.fonts.ready.then(measure);
    return () => observer.disconnect();
  }, [text]);

  const from = points[active];
  const line = (point: Point) => Math.round((point.top - points[0].top) / point.size);
  const related = from
    ? links(
        words,
        active,
        (to) => points[to] !== undefined && Math.abs(line(points[to]) - line(from)) <= 1,
      )
    : [];

  return (
    <h1 ref={ref} className="b-headline" onPointerLeave={() => setActive(start)}>
      <svg aria-hidden className="b-arcs">
        {from &&
          related.map(({ to, weight }, i) => {
            const end = points[to];
            if (!end) return null;
            const inset = from.size * 0.14;
            const step = line(end) - line(from);
            const y1 = step > 0 ? from.top + from.size - inset * 0.6 : from.top + inset;
            const y2 = step < 0 ? end.top + end.size - inset * 0.6 : end.top + inset;
            const lift = Math.min(from.size * 0.7, 20 + Math.abs(end.x - from.x) * 0.14);
            const c1 = step === 0 ? y1 - lift : y2;
            const c2 = step === 0 ? y2 - lift : y1;
            return (
              <path
                key={`${active}-${to}`}
                pathLength={1}
                d={`M${from.x} ${y1} C${from.x} ${c1} ${end.x} ${c2} ${end.x} ${y2}`}
                style={{ strokeWidth: 1.5 + weight * 5, opacity: 0.35 + weight * 0.65, "--i": i } as React.CSSProperties}
              />
            );
          })}
      </svg>
      {words.map((word, i) => {
        const weight = related.find(({ to }) => to === i)?.weight ?? 0;
        return (
          <span key={i}>
            <span
              data-word
              className={i === active ? "b-word b-word-active" : "b-word"}
              style={{ "--w": weight } as React.CSSProperties}
              onPointerEnter={() => setActive(i)}
              onPointerDown={() => setActive(i)}
            >
              {word}
            </span>{" "}
          </span>
        );
      })}
    </h1>
  );
}
