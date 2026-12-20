"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { changePassword, invite, resetLink, saveName, setRole, type LinkResult } from "@/app/admin/people-actions";
import type { ActionResult, Failure } from "@/lib/guard";
import { useAction } from "./action-button";
import { CopyButton } from "./copy-button";

const OFFLINE: Failure = { ok: false, error: "Couldn’t reach the server. Try again." };

function useSubmit() {
  const [pending, startTransition] = useTransition();
  const [fields, setFields] = useState<Record<string, string>>({});
  const submit = <T extends { ok: true }>(action: () => Promise<T | Failure>, onDone: (result: T) => void) =>
    startTransition(async () => {
      const result = await action().catch(() => OFFLINE);
      setFields(("fields" in result && result.fields) || {});
      if (result.ok) onDone(result as T);
      else toast.error((result as Failure).error);
    });
  return { pending, fields, submit };
}

function TextField({ label, error, ...props }: { label: string; error?: string } & React.ComponentProps<"input">) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      <input
        id={id}
        className="input"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function OneTimeLink({ url, note }: { url: string; note: string }) {
  return (
    <div role="status" className="rounded-xl bg-good-soft p-5">
      <p className="font-semibold">{note}</p>
      <p className="mt-2 mb-3 font-mono text-sm break-all">{url}</p>
      <CopyButton text={url}>Copy link</CopyButton>
    </div>
  );
}

export function InviteForm() {
  const router = useRouter();
  const { pending, fields, submit } = useSubmit();
  const [link, setLink] = useState<{ url: string; name: string } | null>(null);
  return (
    <div className="grid gap-5">
      <form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const values = Object.fromEntries(new FormData(form));
          submit<LinkResult & { ok: true }>(
            () => invite(values),
            ({ url }) => {
              setLink({ url, name: String(values.name) });
              form.reset();
              router.refresh();
            },
          );
        }}
      >
        <TextField label="Name" name="name" required maxLength={100} error={fields.name} />
        <TextField label="Email" name="email" type="email" required maxLength={200} error={fields.email} />
        <fieldset>
          <legend className="mb-1.5 font-semibold">Role</legend>
          {[
            ["EDITOR", "Editor", "Content, attendees, inbox and images"],
            ["OWNER", "Owner", "Everything, including settings and people"],
          ].map(([value, label, note]) => (
            <label key={value} className="flex min-h-11 items-start gap-3 py-2">
              <input
                type="radio"
                name="role"
                value={value}
                defaultChecked={value === "EDITOR"}
                className="mt-0.5 size-5 accent-accent"
              />
              <span>
                <span className="block font-semibold">{label}</span>
                <span className="text-muted">{note}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <button className="button justify-self-start" disabled={pending} aria-busy={pending}>
          {pending ? "Making the link" : "Make an invite link"}
        </button>
      </form>
      {link && (
        <OneTimeLink
          url={link.url}
          note={`Send this to ${link.name} yourself. It works once, for three days, and won’t be shown again.`}
        />
      )}
    </div>
  );
}

export function PersonControls({ id, name, role }: { id: string; name: string; role: "OWNER" | "EDITOR" }) {
  const [busy, run] = useAction();
  const { pending, submit } = useSubmit();
  const [url, setUrl] = useState("");
  return (
    <>
      <label className="flex items-center gap-2">
        <span className="sr-only">Role for {name}</span>
        <select
          className="input w-32"
          value={role}
          disabled={busy}
          onChange={(event) => {
            const next = event.target.value;
            if (next === "OWNER" && !confirm(`Make ${name} an owner? They’ll be able to change settings and people.`)) return;
            run(() => setRole(id, next), "Role changed");
          }}
        >
          <option value="EDITOR">Editor</option>
          <option value="OWNER">Owner</option>
        </select>
      </label>
      <button
        type="button"
        className="text-button"
        disabled={pending}
        onClick={() => submit<LinkResult & { ok: true }>(() => resetLink(id), (result) => setUrl(result.url))}
      >
        Reset password<span className="sr-only"> for {name}</span>
      </button>
      {url && (
        <div className="basis-full">
          <OneTimeLink
            url={url}
            note={`Send this to ${name} yourself. It works once, for one day, and won’t be shown again.`}
          />
        </div>
      )}
    </>
  );
}

export function NameForm({ name }: { name: string }) {
  const router = useRouter();
  const { pending, fields, submit } = useSubmit();
  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget));
        submit<ActionResult & { ok: true }>(
          () => saveName(values),
          () => {
            toast.success("Name saved");
            router.refresh();
          },
        );
      }}
    >
      <TextField label="Name" name="name" defaultValue={name} required maxLength={100} autoComplete="name" error={fields.name} />
      <button className="button justify-self-start" disabled={pending} aria-busy={pending}>
        Save name
      </button>
    </form>
  );
}

export function PasswordForm({ email }: { email: string }) {
  const { pending, fields, submit } = useSubmit();
  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        submit<ActionResult & { ok: true }>(
          () => changePassword({ current: String(data.get("current")), password: String(data.get("password")) }),
          () => {
            toast.success("Password changed. Other devices are signed out.");
            form.reset();
          },
        );
      }}
    >
      <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
      <TextField
        label="Current password"
        name="current"
        type="password"
        required
        autoComplete="current-password"
        error={fields.current}
      />
      <TextField
        label="New password, at least 12 characters"
        name="password"
        type="password"
        required
        minLength={12}
        autoComplete="new-password"
        error={fields.password}
      />
      <button className="button justify-self-start" disabled={pending} aria-busy={pending}>
        {pending ? "Changing" : "Change password"}
      </button>
    </form>
  );
}
