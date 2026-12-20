"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { ZodType } from "zod";
import { saveContent } from "@/app/admin/actions";
import { KIND_LABELS, type Field, type Kind } from "@/lib/content";
import { schemas } from "@/lib/validators";
import { FormField, type Values } from "./form-field";

type Status = "DRAFT" | "PUBLISHED";

export function ContentForm({
  kind,
  fields,
  id,
  status,
  defaults,
}: {
  kind: Kind;
  fields: Field[];
  id: string | null;
  status: Status;
  defaults: Values;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const form = useForm<Values>({
    defaultValues: defaults,
    resolver: zodResolver(schemas[kind] as unknown as ZodType<Values, Values>),
  });
  const published = status === "PUBLISHED";

  const save = (next: Status) =>
    form.handleSubmit(
      async () => {
        setBusy(true);
        const values = form.getValues();
        const result = await saveContent({ kind, id, status: next, values }).catch(() => null);
        setBusy(false);
        if (!result) {
          toast.error("Couldn't reach the server. Your changes are still here; try again.");
          return;
        }
        if (!result.ok) {
          toast.error(result.error);
          Object.entries(result.fields ?? {}).forEach(([name, message], i) =>
            form.setError(name, { message }, { shouldFocus: i === 0 }),
          );
          return;
        }
        toast.success(
          next === "DRAFT" ? (published ? "Unpublished" : "Draft saved") : published ? "Changes saved" : "Published",
        );
        form.reset(result.slug ? { ...values, slug: result.slug } : values);
        if (id) router.refresh();
        else router.replace(`/admin/${kind}/${result.id}`);
      },
      () => {
        toast.error("Check the highlighted fields.");
      },
    )();

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save(status);
      }}
      className="grid max-w-3xl gap-7"
    >
      <p>
        <span className={`px-1.5 py-0.5 font-semibold ${published ? "bg-mint" : "bg-yellow"}`}>
          {published ? "Published" : "Draft"}
        </span>{" "}
        <span className="text-muted">
          {published ? "Saved changes go live straight away." : "Only admins can see this."}
        </span>
      </p>
      {fields.map((field) => (
        <FormField key={field.name} field={field} form={form} onUploading={setBusy} />
      ))}
      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-line bg-white py-4">
        {published ? (
          <>
            <button type="submit" className="button" disabled={busy}>
              Save changes
            </button>
            <button type="button" className="button-quiet" disabled={busy} onClick={() => save("DRAFT")}>
              Unpublish
            </button>
          </>
        ) : (
          <>
            <button type="button" className="button" disabled={busy} onClick={() => save("PUBLISHED")}>
              Publish
            </button>
            <button type="submit" className="button-quiet" disabled={busy}>
              Save draft
            </button>
          </>
        )}
        {id ? (
          <a
            href={`/admin/preview/${kind}/${id}`}
            target="_blank"
            className="flex min-h-11 items-center px-2 font-semibold underline underline-offset-4"
          >
            Preview saved version
          </a>
        ) : (
          <span className="px-2 text-muted">Save a draft to preview the {KIND_LABELS[kind].one}.</span>
        )}
      </div>
    </form>
  );
}
