"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import type { ZodType } from "zod";
import { saveContent } from "@/app/admin/actions";
import { KIND_LABELS, type Field, type Kind, type RegMode } from "@/lib/content";
import { schemas } from "@/lib/validators";
import { StatusBadge } from "./admin-ui";
import { FormField, type Values } from "./form-field";
import { useUnsaved } from "./use-unsaved";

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
  const { errors, isDirty } = form.formState;
  const regMode = useWatch({ control: form.control, name: "regMode" }) as RegMode | undefined;
  useUnsaved(isDirty);

  const save = (next: Status) =>
    form.handleSubmit(
      async () => {
        setBusy(true);
        const values = form.getValues();
        const result = await saveContent({ kind, id, status: next, values }).catch(() => null);
        setBusy(false);
        if (!result) {
          toast.error("Couldn’t reach the server. Your changes are still here; try again.");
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
        <StatusBadge status={status} />{" "}
        <span className="text-muted">
          {published ? "Saved changes go live straight away." : "Only admins can see this."}
        </span>
      </p>
      {fields
        .filter(({ name, onlyFor }) => !onlyFor || !regMode || onlyFor.includes(regMode) || errors[name])
        .map((field) => (
          <FormField key={field.name} field={field} form={form} />
        ))}
      <div className="savebar">
        {published ? (
          <>
            <button type="submit" className="button" disabled={busy}>
              Save<span className="max-sm:hidden"> changes</span>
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
            className="text-button px-2"
          >
            Preview<span className="max-sm:hidden"> saved version</span>
          </a>
        ) : (
          <span className="px-2 text-muted max-sm:hidden">Save a draft to preview the {KIND_LABELS[kind].one}.</span>
        )}
        {isDirty && <span className="text-muted max-sm:hidden">Unsaved changes</span>}
      </div>
    </form>
  );
}
