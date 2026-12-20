"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { deleteContent } from "@/app/admin/actions";
import { KIND_LABELS, type Kind } from "@/lib/content";

export function DeleteButton({ kind, id, title }: { kind: Kind; id: string; title: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const remove = () => {
    if (!confirm(`Delete “${title}”? This can't be undone.`)) return;
    startTransition(async () => {
      const result = await deleteContent(kind, id).catch(() => null);
      if (!result?.ok) {
        toast.error(result?.error ?? "Couldn't reach the server. Nothing was deleted.");
        return;
      }
      toast.success(`Deleted the ${KIND_LABELS[kind].one}`);
      router.push(`/admin/${kind}`);
    });
  };

  return (
    <button
      type="button"
      onClick={remove}
      disabled={pending}
      className="min-h-11 font-semibold text-danger underline underline-offset-4"
    >
      {pending ? "Deleting" : "Delete"}
      <span className="sr-only"> {title}</span>
    </button>
  );
}
