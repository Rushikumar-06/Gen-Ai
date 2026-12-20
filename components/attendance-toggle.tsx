"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { markAttendance } from "@/app/admin/manage-actions";

export function AttendanceToggle({ id, name, here }: { id: string; name: string; here: boolean }) {
  const [, startTransition] = useTransition();
  const [checked, setChecked] = useOptimistic(here);
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 font-semibold">
      <input
        type="checkbox"
        className="size-6 accent-good"
        checked={checked}
        onChange={(event) => {
          const next = event.target.checked;
          startTransition(async () => {
            setChecked(next);
            const result = await markAttendance(id, next).catch(() => null);
            if (!result?.ok) toast.error(result?.error ?? "Couldn’t reach the server. Try again.");
          });
        }}
      />
      Here<span className="sr-only">: {name}</span>
    </label>
  );
}
