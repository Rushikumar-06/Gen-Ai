"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { flushSync } from "react-dom";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import type { ZodType } from "zod";
import { saveContent } from "@/app/admin/actions";
import { KIND_LABELS, type Field, type Kind, type RegMode } from "@/lib/content";
import { schemas } from "@/lib/validators";
import { StatusBadge } from "./admin-ui";
import { FormField, type Values } from "./form-field";
import { Icon } from "./icon";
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
  const [busy, setBusy] = useState<Status | null>(null);
  const [more, setMore] = useState(false);
  const form = useForm<Values>({
    defaultValues: defaults,
    resolver: zodResolver(schemas[kind] as unknown as ZodType<Values, Values>),
  });
  const published = status === "PUBLISHED";
  const { errors, isDirty } = form.formState;
  const regMode = useWatch({ control: form.control, name: "regMode" }) as RegMode | undefined;
  useUnsaved(isDirty);

  const reveal = (names: string[]) => {
    if (fields.some(({ name, more }) => more && names.includes(name))) flushSync(() => setMore(true));
  };

  const save = (next: Status) =>
    form.handleSubmit(
      async () => {
        setBusy(next);
        const values = form.getValues();
        const result = await saveContent({ kind, id, status: next, values }).catch(() => null);
        setBusy(null);
        if (!result) {
          toast.error("Couldn’t reach the server. Your changes are still here; try again.");
          return;
        }
        if (!result.ok) {
          toast.error(result.error);
          const problems = Object.entries(result.fields ?? {});
          reveal(problems.map(([name]) => name));
          problems.forEach(([name, message], i) => form.setError(name, { message }, { shouldFocus: i === 0 }));
          return;
        }
        toast.success(
          next === "DRAFT" ? (published ? "Unpublished" : "Draft saved") : published ? "Changes saved" : "Published",
        );
        form.reset(result.slug ? { ...values, slug: result.slug } : values);
        if (id) router.refresh();
        else router.replace(`/admin/${kind}/${result.id}`);
      },
      (problems) => {
        toast.error("Check the highlighted fields.");
        const names = Object.keys(problems);
        reveal(names);
        const first = fields.find(({ name }) => names.includes(name));
        if (first) form.setFocus(first.name);
      },
    )();

  const shown = fields.filter(
    ({ name, onlyFor }) => !onlyFor || !regMode || onlyFor.includes(regMode) || errors[name],
  );
  const main = shown.filter(({ side, more }) => !side && !more);
  const side = shown.filter(({ side }) => side);
  const extra = shown.filter(({ more }) => more);
  const show = (field: Field) => <FormField key={field.name} field={field} form={form} />;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save(status);
      }}
      className="grid gap-10"
    >
      <div className="columns">
        <div className="grid min-w-0 gap-7">{main.map(show)}</div>
        <div className="grid gap-6">
          <div className="panel grid gap-7">
            <p>
              <StatusBadge status={status} />
              <span className="mt-2 block text-muted">
                {published ? "Saved changes go live straight away." : "Only admins can see this."}
              </span>
            </p>
            {side.map(show)}
          </div>
          <details
            className="more panel py-2!"
            open={more}
            onToggle={(event) => setMore(event.currentTarget.open)}
          >
            <summary className="heading text-lg">
              More options
              <Icon name="plus" />
            </summary>
            <div className="grid gap-7 pt-3 pb-4">{extra.map(show)}</div>
          </details>
        </div>
      </div>
      <div className="savebar">
        {published ? (
          <>
            <button type="submit" className="button" disabled={!!busy} aria-busy={busy === "PUBLISHED"}>
              <span>
                Save<span className="max-sm:hidden"> changes</span>
              </span>
            </button>
            <button
              type="button"
              className="button-quiet"
              disabled={!!busy}
              aria-busy={busy === "DRAFT"}
              onClick={() => save("DRAFT")}
            >
              Unpublish
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="button"
              disabled={!!busy}
              aria-busy={busy === "PUBLISHED"}
              onClick={() => save("PUBLISHED")}
            >
              Publish
            </button>
            <button type="submit" className="button-quiet" disabled={!!busy} aria-busy={busy === "DRAFT"}>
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
            <span>
              Preview<span className="max-sm:hidden"> saved version</span>
            </span>
          </a>
        ) : (
          <span className="px-2 text-muted max-sm:hidden">Save a draft to preview the {KIND_LABELS[kind].one}.</span>
        )}
        {isDirty && <span className="text-muted max-sm:hidden">Unsaved changes</span>}
      </div>
    </form>
  );
}
