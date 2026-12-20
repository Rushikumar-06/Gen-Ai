"use client";

import Image from "next/image";
import { useState } from "react";
import { useWatch, type Control, type UseFormReturn } from "react-hook-form";
import type { Field } from "@/lib/content";
import { Markdown } from "./markdown";

export type Values = Record<string, string | boolean>;

export function FormField({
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
      {type === "number" && (
        <input inputMode="numeric" className="input sm:w-32" {...props} {...form.register(name)} />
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
