"use client";

import { Icon } from "./icon";

function swap() {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme = dark ? "light" : "dark";
  try {
    localStorage.setItem("theme", root.dataset.theme);
  } catch {}
}

function spread(from: Element) {
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return swap();
  const root = document.documentElement;
  const { left, top, width, height } = from.getBoundingClientRect();
  const x = left + width / 2;
  const y = top + height / 2;
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.dataset.swap = "";
  const change = document.startViewTransition(swap);
  change.ready
    .then(() =>
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
        { duration: 650, easing: "cubic-bezier(0.4, 0, 0.1, 1)", pseudoElement: "::view-transition-new(root)" },
      ),
    )
    .catch(() => {});
  change.finished.finally(() => delete root.dataset.swap).catch(() => {});
}

export function ThemeToggle({ className = "icon-button", label = false }: { className?: string; label?: boolean }) {
  return (
    <button
      type="button"
      className={className}
      title="Switch between light and dark"
      onClick={(event) => spread(event.currentTarget)}
    >
      <span className="only-light">
        <Icon name="moon" className="size-5" />
      </span>
      <span className="only-dark">
        <Icon name="sun" className="size-5" />
      </span>
      <span className={label ? "only-light" : "sr-only"}>{label ? "Dark" : "Switch between light and dark"}</span>
      {label && <span className="only-dark">Light</span>}
    </button>
  );
}
