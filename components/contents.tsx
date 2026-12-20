"use client";

import { useState } from "react";
import { Mark } from "./mark";
import { ScrollTrigger, useGSAP } from "./motion";

export function Contents({ headings }: { headings: { id: string; text: string }[] }) {
  const [current, setCurrent] = useState(-1);

  useGSAP(() => {
    const targets = headings.map(({ id }) => document.getElementById(id));
    targets.forEach((trigger, i) => {
      const next = targets[i + 1];
      if (trigger)
        ScrollTrigger.create({
          trigger,
          start: "top 35%",
          endTrigger: next ?? trigger.parentElement,
          end: next ? "top 35%" : "bottom top",
          onToggle: ({ isActive, direction }) => {
            if (isActive) setCurrent(i);
            else if (i === 0 && direction < 0) setCurrent(-1);
          },
        });
    });
  });

  return (
    <nav aria-label="On this page" className="max-lg:hidden">
      <h2 className="heading mb-3 text-lg">On this page</h2>
      <div className="relative border-l">
        <Mark on={current} className="mark-line" />
        <ul>
          {headings.map(({ id, text }, i) => (
            <li key={id + i}>
              <a
                href={`#${id}`}
                aria-current={i === current ? "location" : undefined}
                className="block py-1.5 pl-4 text-muted transition-colors hover:text-ink aria-[current]:text-accent"
              >
                {text}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
