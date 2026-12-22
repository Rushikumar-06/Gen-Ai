"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { review } from "@/app/admin/review-actions";

const DONE = {
  PUBLISHED: "Published",
  CHANGES: "Sent back with your note",
  REJECTED: "Declined. The student can see your note.",
};
type Decision = keyof typeof DONE;

export function ReviewPanel({ kind, id, version }: { kind: string; id: string; version: string }) {
  const router = useRouter();
  const note = useRef<HTMLTextAreaElement>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [chosen, setChosen] = useState<Decision | null>(null);

  const decide = (decision: Decision) => {
    setChosen(decision);
    startTransition(async () => {
      const result = await review({ kind, id, version, decision, note: note.current?.value ?? "" }).catch(() => null);
      if (result?.ok) {
        toast.success(DONE[decision]);
        router.push("/admin/submissions");
        return;
      }
      const problem = result?.fields?.note;
      setError(problem ?? "");
      if (problem) note.current?.focus();
      else toast.error(result?.error ?? "Couldn’t reach the server. Nothing was changed.");
    });
  };
  const button = (decision: Decision, label: string, className: string) => (
    <button
      type="button"
      className={className}
      disabled={pending}
      aria-busy={pending && chosen === decision}
      onClick={() => decide(decision)}
    >
      {label}
    </button>
  );

  return (
    <div className="grid gap-5">
      <div>
        {button("PUBLISHED", "Publish", "button w-full")}
        <p className="mt-2 text-[0.9375rem] text-muted">You can edit it afterwards like anything else on the site.</p>
      </div>
      <div className="border-t pt-5">
        <label htmlFor="note" className="mb-1.5 block font-semibold">
          Note to the student
        </label>
        <textarea
          ref={note}
          id="note"
          rows={5}
          maxLength={1000}
          className="input"
          aria-invalid={error ? true : undefined}
          aria-describedby="note-help"
        />
        <p id="note-help" className={`mt-1.5 text-[0.9375rem] ${error ? "font-semibold text-danger" : "text-muted"}`}>
          {error || "Needed when you ask for changes or decline."}
        </p>
        <div className="mt-4 grid gap-2.5">
          {button("CHANGES", "Ask for changes", "button-quiet")}
          {button("REJECTED", "Decline", "button-quiet text-danger")}
        </div>
      </div>
    </div>
  );
}
