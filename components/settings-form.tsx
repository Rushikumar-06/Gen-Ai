"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { flushSync } from "react-dom";
import { useFieldArray, useForm, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { saveSettings } from "@/app/admin/actions";
import { HOME_SECTIONS, SETTINGS_FIELDS, SETTINGS_TABS, type SettingsTab, type SiteSettings } from "@/lib/content";
import { settingsSchema } from "@/lib/validators";
import { FormField, type Values } from "./form-field";
import { Icon } from "./icon";
import { MoveButtons } from "./move-buttons";
import { useUnsaved } from "./use-unsaved";

const TABS = Object.keys(SETTINGS_TABS) as SettingsTab[];

const tabOf = (name: string): SettingsTab =>
  name === "home" || name === "menu"
    ? name
    : (SETTINGS_FIELDS.find(({ fields }) => fields.some((field) => field.name === name))?.tab ?? "club");

export function SettingsForm({ defaults }: { defaults: SiteSettings }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<SettingsTab>("club");
  const form = useForm<SiteSettings>({ defaultValues: defaults, resolver: zodResolver(settingsSchema) });
  const { errors, isDirty } = form.formState;
  const home = useFieldArray({ control: form.control, name: "home", keyName: "key" });
  const menu = useFieldArray({ control: form.control, name: "menu", keyName: "key" });

  useUnsaved(isDirty);

  const save = form.handleSubmit(
    async (values) => {
      setBusy(true);
      const result = await saveSettings(values).catch(() => null);
      setBusy(false);
      if (!result?.ok) {
        toast.error(result?.error ?? "Couldn’t reach the server. Your changes are still here; try again.");
        const problems = Object.entries(result?.fields ?? {});
        if (problems.length > 0) flushSync(() => setTab(tabOf(problems[0][0])));
        problems.forEach(([name, message], i) =>
          form.setError(name as keyof SiteSettings, { message }, { shouldFocus: i === 0 }),
        );
        return;
      }
      toast.success("Settings saved");
      form.reset(values);
      router.refresh();
    },
    (problems) => {
      toast.error("Check the highlighted fields.");
      const names = Object.keys(problems);
      const next = names.some((name) => tabOf(name) === tab) ? tab : tabOf(names[0]);
      flushSync(() => setTab(next));
      document.querySelector<HTMLElement>(`#panel-${next} [aria-invalid]`)?.focus();
    },
  );

  const groups = (of: SettingsTab) =>
    SETTINGS_FIELDS.filter((group) => group.tab === of).map((group) => (
      <fieldset key={group.title} className="panel grid gap-7 sm:p-8">
        <legend className="sr-only">{group.title}</legend>
        <div>
          <h2 className="title text-2xl">{group.title}</h2>
          {group.help && <p className="mt-2 text-muted">{group.help}</p>}
        </div>
        {group.fields.map((field) => (
          <FormField key={field.name} field={field} form={form as unknown as UseFormReturn<Values>} />
        ))}
      </fieldset>
    ));

  const homeSections = (
    <fieldset className="panel sm:p-8">
      <legend className="sr-only">Home page sections</legend>
      <h2 className="title text-2xl">Home page sections</h2>
      <p className="mt-2 mb-4 text-muted">A section stays hidden while it has nothing to show.</p>
      <ul className="divide-y">
        {home.fields.map((section, i) => (
          <li key={section.key} className="flex flex-wrap items-end gap-4 py-4">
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
  );

  const menuLinks = (
    <fieldset className="panel sm:p-8">
      <legend className="sr-only">Menu</legend>
      <h2 className="title text-2xl">Menu</h2>
      <p className="mt-2 mb-4 text-muted">Home is always first. A link’s text is also the title of its page.</p>
      <ul className="divide-y">
        {menu.fields.map((link, i) => (
          <li key={link.key} className="flex flex-wrap items-end gap-4 py-4">
            <TextInput label="Text" error={errors.menu?.[i]?.label?.message} {...form.register(`menu.${i}.label`)} />
            <TextInput label="Link" error={errors.menu?.[i]?.href?.message} {...form.register(`menu.${i}.href`)} />
            <Visible {...form.register(`menu.${i}.visible`)} />
            <MoveButtons
              label={`menu link ${i + 1}`}
              index={i}
              count={menu.fields.length}
              onMove={(to) => menu.move(i, to)}
            />
            <button type="button" className="text-button text-danger" onClick={() => menu.remove(i)}>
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
        <Icon name="plus" />
        Add a link
      </button>
    </fieldset>
  );

  return (
    <form noValidate onSubmit={save} className="grid gap-8">
      <div
        role="tablist"
        aria-label="Settings"
        className="-mx-5 flex gap-1 overflow-x-auto px-5 py-1 [scrollbar-width:none] md:-mx-1 md:px-1"
        onKeyDown={(event) => {
          const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
          if (!step) return;
          const next = TABS[(TABS.indexOf(tab) + step + TABS.length) % TABS.length];
          flushSync(() => setTab(next));
          document.getElementById(`tab-${next}`)?.focus();
        }}
      >
        {TABS.map((id) => (
          <button
            key={id}
            id={`tab-${id}`}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
            className={`inline-flex min-h-11 shrink-0 items-center rounded-lg px-4 font-semibold transition-colors ${tab === id ? "bg-accent-soft text-accent" : "text-muted hover:bg-sunken hover:text-ink"}`}
          >
            {SETTINGS_TABS[id]}
          </button>
        ))}
      </div>
      {TABS.map((id) => (
        <div key={id} id={`panel-${id}`} role="tabpanel" aria-labelledby={`tab-${id}`} hidden={tab !== id}>
          <div className="grid max-w-5xl gap-6">
            {groups(id)}
            {id === "home" && homeSections}
            {id === "menu" && menuLinks}
          </div>
        </div>
      ))}
      <div className="savebar">
        <button className="button" disabled={busy} aria-busy={busy}>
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
      <input type="checkbox" className="size-5 accent-accent" {...props} />
      Show
    </label>
  );
}
