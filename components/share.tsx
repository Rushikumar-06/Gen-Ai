"use client";

import { useState } from "react";
import { Icon } from "./icon";

export function Share({ url, title, only }: { url: string; title: string; only?: "copy" }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const encoded = encodeURIComponent(url);
  return (
    <div>
      {!only && <h2 className="mb-2 font-semibold">Share</h2>}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="button-quiet px-4"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setState("copied");
            } catch {
              setState("failed");
            }
            setTimeout(() => setState("idle"), 2500);
          }}
        >
          <Icon name={state === "copied" ? "check" : "link"} />
          <span aria-live="polite">
            {state === "copied" ? "Link copied" : state === "failed" ? "Couldn’t copy" : "Copy link"}
          </span>
        </button>
        {!only && (
          <>
            <a
              className="button-quiet px-4"
              href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp
            </a>
            <a
              className="button-quiet px-4"
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              LinkedIn
            </a>
          </>
        )}
      </div>
    </div>
  );
}
