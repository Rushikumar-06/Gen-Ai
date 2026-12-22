"use client";

import Image from "next/image";
import { useState } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import type { Field } from "@/lib/content";
import { FileButton, ImagePicker } from "./image-picker";
import { Markdown } from "./markdown";

export type Values = Record<string, string | boolean>;

export function FormField({ field, form }: { field: Field; form: UseFormReturn<Values> }) {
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
          <input type="checkbox" className="size-5 accent-accent" {...props} {...form.register(name)} />
          {label}
        </label>
        {notes}
      </div>
    );

  const Label = type === "image" ? "p" : "label";
  return (
    <div>
      <Label htmlFor={type === "image" ? undefined : name} className="mb-1.5 block font-semibold">
        {label}
        {!required && <span className="font-normal text-muted"> (optional)</span>}
      </Label>
      {type === "select" && (
        <select className="input" {...props} {...form.register(name)}>
          <option value="" disabled={!field.empty}>
            {field.empty ?? "Choose one"}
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
        <MarkdownField form={form} name={name} plain={field.plain}>
          <textarea rows={18} className="input rounded-t-none leading-relaxed" {...props} {...form.register(name)} />
        </MarkdownField>
      )}
      {type === "image" && <ImageField form={form} name={name} label={label} described={described || undefined} plain={field.plain} />}
      {notes}
    </div>
  );
}

const TOOLS = [
  { label: "Heading", show: "H", before: "## ", line: true },
  { label: "Bold", show: "B", before: "**", after: "**" },
  { label: "Italic", show: "I", before: "*", after: "*" },
  { label: "List", show: "List", before: "- ", line: true },
  { label: "Quote", show: "Quote", before: "> ", line: true },
  { label: "Link", show: "Link", before: "[", after: "](https://)" },
  { label: "Code", show: "Code", before: "`", after: "`" },
];

function insert(area: HTMLTextAreaElement, text: string, from: number, to: number) {
  area.focus();
  area.setSelectionRange(from, to);
  if (document.execCommand("insertText", false, text)) return;
  area.setRangeText(text, from, to, "end");
  area.dispatchEvent(new Event("input", { bubbles: true }));
}

function format(area: HTMLTextAreaElement, { before, after = "", line }: (typeof TOOLS)[number]) {
  const { value, selectionStart: start, selectionEnd: end } = area;
  if (line) {
    const from = value.lastIndexOf("\n", start - 1) + 1;
    const text = value.slice(from, end).replace(/^/gm, before);
    insert(area, text, from, end);
    return;
  }
  const chosen = value.slice(start, end);
  if (before === "`" && chosen.includes("\n")) {
    insert(area, `\`\`\`\n${chosen}\n\`\`\``, start, end);
    return;
  }
  insert(area, before + chosen + after, start, end);
  area.setSelectionRange(start + before.length, start + before.length + chosen.length);
}

function MarkdownField({
  form,
  name,
  plain,
  children,
}: {
  form: UseFormReturn<Values>;
  name: string;
  plain?: boolean;
  children: React.ReactNode;
}) {
  const [preview, setPreview] = useState(false);
  const text = String(useWatch({ control: form.control, name }) ?? "");
  const area = () => document.getElementById(name) as HTMLTextAreaElement;
  const tool = "min-h-11 min-w-11 rounded-md px-3 font-semibold hover:bg-line disabled:text-muted";
  return (
    <>
      <div className="flex flex-wrap items-center rounded-t-lg border border-b-0 border-control bg-sunken p-1">
        {TOOLS.map((item) => (
          <button
            key={item.label}
            type="button"
            aria-label={item.label}
            disabled={preview}
            onClick={() => format(area(), item)}
            className={`${tool} ${item.label === "Italic" ? "italic" : ""}`}
          >
            {item.show}
          </button>
        ))}
{!plain && (
        <ImagePicker
          className={tool}
          onPick={(image) => {
            setPreview(false);
            const { value, selectionEnd } = area();
            const lineEnd = value.indexOf("\n", selectionEnd);
            const at = lineEnd < 0 ? value.length : lineEnd;
            requestAnimationFrame(() => insert(area(), `\n\n![Describe this image](${image.url})\n`, at, at));
          }}
        >
          Image
        </ImagePicker>
        )}
        <button
          type="button"
          aria-pressed={preview}
          onClick={() => setPreview(!preview)}
          className={`${tool} ml-auto text-accent`}
        >
          {preview ? "Keep writing" : "Preview"}
        </button>
      </div>
      <div hidden={preview}>{children}</div>
      {preview && (
        <div className="min-h-64 rounded-b-lg border border-control p-5">
          <Markdown>{text || "Nothing written yet."}</Markdown>
        </div>
      )}
    </>
  );
}

function ImageField({
  form,
  name,
  label,
  described,
  plain,
}: {
  form: UseFormReturn<Values>;
  name: string;
  label: string;
  described?: string;
  plain?: boolean;
}) {
  const url = String(useWatch({ control: form.control, name }) ?? "");
  const set = (value: string) => {
    form.setValue(name, value, { shouldDirty: true });
    form.clearErrors(name);
  };
  const text = (
    <>
      {url ? "Change image" : plain ? "Upload an image" : "Choose an image"}
      <span className="sr-only"> for {label}</span>
    </>
  );
  return (
    <div className="flex flex-wrap items-end gap-4">
      {url && (
        <Image src={url} alt="Current image" width={256} height={160} className="h-40 w-auto rounded-lg bg-sunken" />
      )}
      {plain ? (
        <FileButton
          id={name}
          aria-describedby={described}
          className="button-quiet"
          label={text}
          onDone={(image) => set(image.url)}
        />
      ) : (
        <ImagePicker id={name} aria-describedby={described} onPick={(image) => set(image.url)}>
          {text}
        </ImagePicker>
      )}
      {url && (
        <button type="button" className="text-button text-danger" onClick={() => set("")}>
          Remove image<span className="sr-only"> for {label}</span>
        </button>
      )}
    </div>
  );
}
