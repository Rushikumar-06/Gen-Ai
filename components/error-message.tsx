"use client";

import { useSyncExternalStore, useTransition } from "react";
import { Message } from "./message";

const watch = (onChange: () => void) => {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
};

export function ErrorMessage({ retry, home = "/" }: { retry: () => void; home?: string }) {
  const online = useSyncExternalStore(
    watch,
    () => navigator.onLine,
    () => true,
  );
  const [busy, startRetry] = useTransition();
  return (
    <Message
      tiles={[online ? { color: "red", icon: "alert" } : { color: "gray", icon: "offline" }]}
      title={online ? "This page didn’t load" : "You’re offline"}
      text={
        online
          ? "Something failed on our side. It usually recovers within a minute."
          : "Check your internet connection, then try again."
      }
    >
      <button className="button" disabled={busy} onClick={() => startRetry(() => retry())}>
        {busy ? "Trying again" : "Try again"}
      </button>
      <a className="button-quiet" href={home}>
        {home === "/" ? "Go to the home page" : "Go to the dashboard"}
      </a>
    </Message>
  );
}
