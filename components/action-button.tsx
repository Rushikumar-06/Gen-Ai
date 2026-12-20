"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/guard";

export function useAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<ActionResult>, done?: string, after?: () => void) =>
    startTransition(async () => {
      const result = await action().catch(() => null);
      if (!result?.ok) {
        toast.error(result?.error ?? "Couldn’t reach the server. Nothing was changed.");
        return;
      }
      if (done) toast.success(done);
      if (after) after();
      else router.refresh();
    });
  return [pending, run] as const;
}

export function ActionButton({
  action,
  question,
  done,
  goTo,
  className = "text-button",
  children,
}: {
  action: () => Promise<ActionResult>;
  question?: string;
  done?: string;
  goTo?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [pending, run] = useAction();
  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      onClick={() => {
        if (!question || confirm(question)) run(action, done, goTo ? () => router.push(goTo) : undefined);
      }}
    >
      {children}
    </button>
  );
}
