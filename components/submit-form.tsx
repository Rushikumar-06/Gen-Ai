"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { ZodType } from "zod";
import { submitWork } from "@/app/(public)/submit/actions";
import type { Field, SubmitKind } from "@/lib/content";
import { submissionSchemas } from "@/lib/validators";
import { FormField, type Values } from "./form-field";
import { useUnsaved } from "./use-unsaved";

export function SubmitForm({
  kind,
  id,
  fields,
  defaults,
  button,
}: {
  kind: SubmitKind;
  id: string | null;
  fields: Field[];
  defaults: Values;
  button: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const form = useForm<Values>({
    defaultValues: defaults,
    resolver: zodResolver(submissionSchemas[kind] as unknown as ZodType<Values, Values>),
  });
  const { isDirty } = form.formState;
  useUnsaved(isDirty);

  const send = form.handleSubmit(
    async () => {
      setBusy(true);
      const values = form.getValues();
      const result = await submitWork({ kind, id, values }).catch(() => null);
      setBusy(false);
      if (!result?.ok) {
        toast.error(result?.error ?? "Couldn’t reach the server. Your work is still here; try again.");
        Object.entries(result?.fields ?? {}).forEach(([name, message], i) =>
          form.setError(name, { message }, { shouldFocus: i === 0 }),
        );
        return;
      }
      toast.success("Sent for review");
      form.reset(values);
      if (id) router.refresh();
      else router.replace(`/submit/${kind}/${result.id}`);
    },
    () => toast.error("Check the highlighted fields."),
  );

  return (
    <form noValidate onSubmit={send} className="grid max-w-[46rem] gap-7">
      {fields.map((field) => (
        <FormField key={field.name} field={field} form={form} />
      ))}
      <div className="flex flex-wrap items-center gap-4">
        <button className="button max-sm:w-full" disabled={busy} aria-busy={busy}>
          {busy ? "Sending" : button}
        </button>
        {isDirty && <span className="text-muted">Not sent yet</span>}
      </div>
    </form>
  );
}
