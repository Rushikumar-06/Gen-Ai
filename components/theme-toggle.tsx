"use client";

import { Icon } from "./icon";

export function ThemeToggle({ className = "icon-button", label = false }: { className?: string; label?: boolean }) {
  return (
    <button
      type="button"
      className={className}
      title="Switch between light and dark"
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
      <span className={label ? "only-light" : "sr-only"}>{label ? "Dark" : "Switch between light and dark"}</span>
      {label && <span className="only-dark">Light</span>}
    </button>
  );
}
