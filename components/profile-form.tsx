"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useFieldArray, useForm, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import type { ZodType } from "zod";
import { saveProfile } from "@/app/(public)/account/actions";
import { ENTRY_KINDS, type Entry, type EntryKind, type Field } from "@/lib/content";
import { profileSchema } from "@/lib/validators";
import { Badge } from "./admin-ui";
import { FormField, type Values } from "./form-field";
import { Icon } from "./icon";
import { useUnsaved } from "./use-unsaved";

export type ProfileValues = {
  handle: string;
  headline: string;
  bio: string;
  skills: string;
  githubUrl: string;
  linkedinUrl: string;
  websiteUrl: string;
  entries: Entry[];
};

const ABOUT: Field[] = [
  { name: "headline", label: "Headline", type: "text", help: "One line, such as “Second year, building voice apps”." },
  { name: "bio", label: "About you", type: "textarea" },
  { name: "skills", label: "Skills", type: "text", help: "Separate them with commas. People can search for these." },
];
const LINKS: Field[] = [
  { name: "githubUrl", label: "GitHub", type: "url" },
  { name: "linkedinUrl", label: "LinkedIn", type: "url" },
  { name: "websiteUrl", label: "Website", type: "url" },
  {
    name: "handle",
    label: "Profile address",
    type: "text",
    help: "The end of your profile’s link. Leave it empty to make one from your name.",
  },
];

export function ProfileForm({ defaults, isPublic }: { defaults: ProfileValues; isPublic: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"save" | "switch" | null>(null);
  const form = useForm<ProfileValues>({
    defaultValues: defaults,
    resolver: zodResolver(profileSchema as unknown as ZodType<ProfileValues, ProfileValues>),
  });
  const { errors, isDirty } = form.formState;
  const entries = useFieldArray({ control: form.control, name: "entries" });
  useUnsaved(isDirty);

  const save = (next: boolean) =>
    form.handleSubmit(
      async () => {
        setBusy(next === isPublic ? "save" : "switch");
        const values = form.getValues();
        const result = await saveProfile({ isPublic: next, values }).catch(() => null);
        setBusy(null);
        if (!result?.ok) {
          toast.error(result?.error ?? "Couldn’t reach the server. Your changes are still here; try again.");
          Object.entries(result?.fields ?? {}).forEach(([name, message], i) =>
            form.setError(name as keyof ProfileValues, { message }, { shouldFocus: i === 0 }),
          );
          return;
        }
        toast.success(next === isPublic ? "Profile saved" : next ? "Your profile is public" : "Only you can see your profile now");
        form.reset({ ...values, handle: result.handle });
        router.refresh();
      },
      () => toast.error("Check the highlighted fields."),
    )();

  const show = (field: Field) => (
    <FormField key={field.name} field={field} form={form as unknown as UseFormReturn<Values>} />
  );

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save(isPublic);
      }}
      className="grid gap-12 [&>section]:max-w-[50rem]"
    >
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Badge tone={isPublic ? "good" : "quiet"}>{isPublic ? "Public" : "Private"}</Badge>
        <span className="text-muted">
          {isPublic ? "Anyone can see your profile and share its link." : "Only you can see this until you publish it."}
        </span>
        {isPublic && (
          <Link href={`/students/${defaults.handle}`} className="link inline-flex min-h-11 items-center">
            View your profile
          </Link>
        )}
      </p>
      <section className="grid gap-7">
        <h2 className="sr-only">About you</h2>
        {ABOUT.map(show)}
      </section>
      <section>
        <h2 className="title mb-5 text-2xl">Links</h2>
        <div className="grid gap-7 sm:grid-cols-2">{LINKS.map(show)}</div>
      </section>
      {(Object.keys(ENTRY_KINDS) as EntryKind[]).map((kind) => {
        const { one, many } = ENTRY_KINDS[kind];
        const mine = entries.fields.map((entry, i) => ({ ...entry, i })).filter((entry) => entry.kind === kind);
        return (
          <section key={kind}>
            <h2 className="title text-2xl">{many}</h2>
            <ul className="rows">
              {mine.map(({ id, i, title }) => {
                const problems = errors.entries?.[i];
                const input = (name: keyof Entry, label: string, props: React.ComponentProps<"input"> = {}) => (
                  <Labelled label={label} error={problems?.[name]?.message}>
                    {(shared) => (
                      <input className="input" {...props} {...shared} {...form.register(`entries.${i}.${name}`)} />
                    )}
                  </Labelled>
                );
                return (
                  <li key={id} className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_11rem]">
                    {input("title", "Title", { maxLength: 120 })}
                    {input("when", "When", { maxLength: 40, placeholder: "March 2027" })}
                    <div className="sm:col-span-2">
                      <Labelled label="Details" error={problems?.detail?.message}>
                        {(shared) => (
                          <textarea
                            rows={2}
                            maxLength={500}
                            className="input"
                            {...shared}
                            {...form.register(`entries.${i}.detail`)}
                          />
                        )}
                      </Labelled>
                    </div>
                    {input("url", "Link", { type: "url", placeholder: "https://" })}
                    <p className="flex items-end sm:justify-end">
                      <button type="button" className="text-button text-danger" onClick={() => entries.remove(i)}>
                        Remove<span className="sr-only"> {title || one}</span>
                      </button>
                    </p>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              className="button-quiet mt-2"
              disabled={entries.fields.length >= 40}
              onClick={() => entries.append({ kind, title: "", detail: "", url: "", when: "" })}
            >
              <Icon name="plus" className="size-4" />
              Add {/^[aeiou]/.test(one) ? "an" : "a"} {one}
            </button>
          </section>
        );
      })}
      <div className="savebar">
        <button className={isPublic ? "button" : "button-quiet"} disabled={!!busy} aria-busy={busy === "save"}>
          Save
        </button>
        <button
          type="button"
          className={isPublic ? "button-quiet" : "button"}
          disabled={!!busy}
          aria-busy={busy === "switch"}
          onClick={() => save(!isPublic)}
        >
          {isPublic ? "Make it private" : "Save and publish"}
        </button>
        {isDirty && <span className="text-muted max-sm:hidden">Unsaved changes</span>}
      </div>
    </form>
  );
}

function Labelled({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: (shared: { "aria-invalid"?: true }) => React.ReactNode;
}) {
  return (
    <div>
      <label className="block">
        <span className="mb-1.5 block font-semibold">{label}</span>
        {children(error ? { "aria-invalid": true } : {})}
      </label>
      {error && <p className="mt-1.5 font-semibold text-danger">{error}</p>}
    </div>
  );
}
