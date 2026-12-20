"use client";

import { Icon } from "./icon";

export function ThemeToggle({ className = "icon-button", label }: { className?: string; label?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        const root = document.documentElement;
        const dark = root.dataset.theme
          ? root.dataset.theme === "dark"
          : matchMedia("(prefers-color-scheme: dark)").matches;
        root.dataset.theme = dark ? "light" : "dark";
        try {
          localStorage.setItem("theme", root.dataset.theme);
        } catch {}
      }}
    >
      <span className="only-light">
        <Icon name="moon" className="size-[1.375rem]" />
      </span>
      <span className="only-dark">
        <Icon name="sun" className="size-[1.375rem]" />
      </span>
      {label ? <span>{label}</span> : <span className="sr-only">Switch between light and dark</span>}
    </button>
  );
}
