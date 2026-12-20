"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch, type Control, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import type { ZodType } from "zod";
import { saveContent } from "@/app/admin/actions";
import { FIELDS, KIND_LABELS, type Field, type Kind } from "@/lib/content";
import { schemas } from "@/lib/validators";
import { Markdown } from "./markdown";

type Values = Record<string, string | boolean>;
type Status = "DRAFT" | "PUBLISHED";

export function ContentForm({
  kind,
  id,
  status,
  defaults,
}: {
  kind: Kind;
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
      {FIELDS[kind].map((field) => (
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

function FormField({
  field,
  form,
  onUploading,
}: {
  field: Field;
  form: UseFormReturn<Values>;
  onUploading: (uploading: boolean) => void;
}) {
  const { name, label, type, required, help, options } = field;
  const error = form.formState.errors[name]?.message;
  const described = [help && `${name}-help`, error && `${name}-error`].filter(Boolean).join(" ");
  const props = {
    id: name,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": described || undefined,
    "aria-required": required,
  };
  const notes = (
    <>
      {help && (
        <p id={`${name}-help`} className="mt-1.5 text-muted">
          {help}
        </p>
      )}
      {error && (
        <p id={`${name}-error`} className="mt-1.5 font-semibold text-danger">
          {error}
        </p>
      )}
    </>
  );

  if (type === "checkbox")
    return (
      <div>
        <label className="flex min-h-11 items-center gap-3 font-semibold">
          <input type="checkbox" className="size-5 accent-ink" {...props} {...form.register(name)} />
          {label}
        </label>
        {notes}
      </div>
    );

  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block font-semibold">
        {label}
        {!required && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {type === "select" && (
        <select className="input" {...props} {...form.register(name)}>
          <option value="" disabled>
            Choose one
          </option>
          {Object.entries(options ?? {}).map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      )}
      {type === "textarea" && <textarea rows={4} className="input" {...props} {...form.register(name)} />}
      {(type === "text" || type === "url") && (
        <input type={type} className="input" {...props} {...form.register(name)} />
      )}
      {type === "datetime" && (
        <input type="datetime-local" className="input sm:w-72" {...props} {...form.register(name)} />
      )}
      {type === "markdown" && (
        <MarkdownField control={form.control} name={name}>
          <textarea rows={20} className="input leading-relaxed" {...props} {...form.register(name)} />
        </MarkdownField>
      )}
      {type === "image" && <ImageField form={form} name={name} inputProps={props} onUploading={onUploading} />}
      {notes}
    </div>
  );
}

function MarkdownField({
  control,
  name,
  children,
}: {
  control: Control<Values>;
  name: string;
  children: React.ReactNode;
}) {
  const [preview, setPreview] = useState(false);
  const text = String(useWatch({ control, name }) ?? "");
  return (
    <>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">
          Markdown: ## heading, **bold**, - list, [text](link), ``` for code.
        </p>
        <button
          type="button"
          aria-pressed={preview}
          onClick={() => setPreview(!preview)}
          className="min-h-11 font-semibold underline underline-offset-4"
        >
          {preview ? "Keep writing" : "Show formatted"}
        </button>
      </div>
      <div hidden={preview}>{children}</div>
      {preview && (
        <div className="min-h-64 rounded-md border border-line p-5">
          <Markdown>{text || "Nothing written yet."}</Markdown>
        </div>
      )}
    </>
  );
}

function ImageField({
  form,
  name,
  inputProps,
  onUploading,
}: {
  form: UseFormReturn<Values>;
  name: string;
  inputProps: React.InputHTMLAttributes<HTMLInputElement>;
  onUploading: (uploading: boolean) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const url = String(useWatch({ control: form.control, name }) ?? "");

  const upload = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (!file) return;
    form.clearErrors(name);
    if (file.size > 2 * 1024 * 1024) {
      form.setError(name, { message: "Choose an image under 2 MB." });
      input.value = "";
      return;
    }
    const body = new FormData();
    body.set("file", file);
    setUploading(true);
    onUploading(true);
    const result: { url?: string; error?: string } = await fetch("/api/upload", { method: "POST", body })
      .then((response) => response.json())
      .catch(() => ({ error: "The upload didn't go through. Try again." }));
    setUploading(false);
    onUploading(false);
    input.value = "";
    if (result.url) form.setValue(name, result.url, { shouldDirty: true });
    else form.setError(name, { message: result.error ?? "The upload didn't go through. Try again." });
  };

  return (
    <div className="grid gap-3">
      {url && (
        <div className="flex flex-wrap items-end gap-4">
          <Image src={url} alt="Current image" width={256} height={160} className="h-40 w-auto rounded-md" />
          <button
            type="button"
            className="min-h-11 font-semibold text-danger underline underline-offset-4"
            onClick={() => form.setValue(name, "", { shouldDirty: true })}
          >
            Remove image
          </button>
        </div>
      )}
      <input
        {...inputProps}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={uploading}
        onChange={(event) => upload(event.target)}
        className="block w-full file:mr-4 file:min-h-11 file:cursor-pointer file:rounded-md file:border-0 file:bg-surface file:px-5 file:font-semibold file:text-ink"
      />
      <p className="text-muted">{uploading ? "Uploading the image." : "JPG, PNG or WebP, up to 2 MB."}</p>
    </div>
  );
}
