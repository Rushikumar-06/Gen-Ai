"use client";

import { useState } from "react";
import { Icon } from "./icon";

export function CopyButton({
  text,
  className = "button-quiet px-4",
  children,
}: {
  text: string;
  className?: string;
  children: React.ReactNode;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setState("copied");
        } catch {
          setState("failed");
        }
        setTimeout(() => setState("idle"), 2500);
      }}
    >
      <Icon name={state === "copied" ? "check" : "link"} />
      <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Couldn’t copy" : children}</span>
    </button>
  );
}
