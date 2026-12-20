"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useFieldArray, useForm, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { saveSettings } from "@/app/admin/actions";
import { HOME_SECTIONS, SETTINGS_FIELDS, type SiteSettings } from "@/lib/content";
import { settingsSchema } from "@/lib/validators";
import { FormField, type Values } from "./form-field";
import { MoveButtons } from "./move-buttons";

export function SettingsForm({ defaults }: { defaults: SiteSettings }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const form = useForm<SiteSettings>({ defaultValues: defaults, resolver: zodResolver(settingsSchema) });
  const { errors, isDirty } = form.formState;
  const home = useFieldArray({ control: form.control, name: "home", keyName: "key" });
  const menu = useFieldArray({ control: form.control, name: "menu", keyName: "key" });

  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  const save = form.handleSubmit(
    async (values) => {
      setBusy(true);
      const result = await saveSettings(values).catch(() => null);
      setBusy(false);
      if (!result?.ok) {
        toast.error(result?.error ?? "Couldn't reach the server. Your changes are still here; try again.");
        Object.entries(result?.fields ?? {}).forEach(([name, message], i) =>
          form.setError(name as keyof SiteSettings, { message }, { shouldFocus: i === 0 }),
        );
        return;
      }
      toast.success("Settings saved");
      form.reset(values);
      router.refresh();
    },
    () => {
      toast.error("Check the highlighted fields.");
    },
  );

  return (
    <form noValidate onSubmit={save} className="grid max-w-3xl gap-14">
      {SETTINGS_FIELDS.map((section) => (
        <fieldset key={section.title} className="grid gap-7">
          <legend className="mb-5 text-2xl font-bold">{section.title}</legend>
          {section.fields.map((field) => (
            <FormField
              key={field.name}
              field={field}
              form={form as unknown as UseFormReturn<Values>}
              onUploading={setBusy}
            />
          ))}
        </fieldset>
      ))}

      <fieldset>
        <legend className="mb-2 text-2xl font-bold">Home page sections</legend>
        <p className="mb-5 text-muted">A section stays hidden while it has nothing to show.</p>
        <ul>
          {home.fields.map((section, i) => (
            <li key={section.key} className="flex flex-wrap items-end gap-4 border-t border-line py-4">
              <TextInput
                label={`Title for “${HOME_SECTIONS[section.id]}”`}
                error={errors.home?.[i]?.title?.message}
                {...form.register(`home.${i}.title`)}
              />
              <Visible {...form.register(`home.${i}.visible`)} />
              <MoveButtons
                label={HOME_SECTIONS[section.id]}
                index={i}
                count={home.fields.length}
                onMove={(to) => home.move(i, to)}
              />
            </li>
          ))}
        </ul>
      </fieldset>

      <fieldset>
        <legend className="mb-5 text-2xl font-bold">Menu</legend>
        <ul>
          {menu.fields.map((link, i) => (
            <li key={link.key} className="flex flex-wrap items-end gap-4 border-t border-line py-4">
              <TextInput
                label="Text"
                error={errors.menu?.[i]?.label?.message}
                {...form.register(`menu.${i}.label`)}
              />
              <TextInput
                label="Link"
                error={errors.menu?.[i]?.href?.message}
                {...form.register(`menu.${i}.href`)}
              />
              <Visible {...form.register(`menu.${i}.visible`)} />
              <MoveButtons
                label={`menu link ${i + 1}`}
                index={i}
                count={menu.fields.length}
                onMove={(to) => menu.move(i, to)}
              />
              <button
                type="button"
                className="min-h-11 font-semibold text-danger underline underline-offset-4"
                onClick={() => menu.remove(i)}
              >
                Remove<span className="sr-only"> menu link {i + 1}</span>
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="button-quiet mt-4"
          disabled={menu.fields.length >= 10}
          onClick={() => menu.append({ label: "", href: "", visible: true })}
        >
          Add a link
        </button>
      </fieldset>

      <div className="sticky bottom-0 flex items-center gap-4 border-t border-line bg-white py-4">
        <button className="button" disabled={busy}>
          Save settings
        </button>
        {isDirty && <span className="text-muted">You have unsaved changes.</span>}
      </div>
    </form>
  );
}

function TextInput({
  label,
  error,
  ...props
}: { label: string; error?: string } & React.ComponentProps<"input">) {
  return (
    <div className="min-w-48 flex-1">
      <label className="block">
        <span className="mb-1.5 block font-semibold">{label}</span>
        <input
          className="input"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${props.name}-error` : undefined}
          {...props}
        />
      </label>
      {error && (
        <p id={`${props.name}-error`} className="mt-1.5 font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function Visible(props: React.ComponentProps<"input">) {
  return (
    <label className="flex min-h-11 items-center gap-2 font-semibold">
      <input type="checkbox" className="size-5 accent-ink" {...props} />
      Show
    </label>
  );
}
