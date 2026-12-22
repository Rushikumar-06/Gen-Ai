"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { changePassword, deleteMyAccount, saveDetails } from "@/app/account-actions";
import type { ActionResult, Failure } from "@/lib/guard";
import { BranchOptions } from "./branch-options";
import { Field } from "./fields";

const OFFLINE: Failure = { ok: false, error: "Couldn’t reach the server. Try again." };

export function useSubmit() {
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

export function DetailsForm({
  name,
  branchId,
  branches,
}: {
  name: string;
  branchId?: string | null;
  branches?: { id: string; name: string; college: string }[];
}) {
  const router = useRouter();
  const { pending, fields, submit } = useSubmit();
  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget));
        if (branches && values.branchId !== branchId && !confirm("Change your branch? What you’ve already posted keeps the old one."))
          return;
        submit<ActionResult & { ok: true }>(
          () => saveDetails(values),
          () => {
            toast.success("Details saved");
            router.refresh();
          },
        );
      }}
    >
      <Field name="name" label="Name" defaultValue={name} maxLength={100} autoComplete="name" error={fields.name} />
      {branches && (
        <Field
          name="branchId"
          label="Branch"
          defaultValue={branchId ?? ""}
          error={fields.branchId}
          options={<BranchOptions branches={branches} />}
        />
      )}
      <button className="button justify-self-start" disabled={pending} aria-busy={pending}>
        Save details
      </button>
    </form>
  );
}

export function PasswordForm({ email }: { email: string }) {
  const { pending, fields, submit } = useSubmit();
  return (
    <form
      noValidate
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
      <Field name="current" label="Current password" type="password" autoComplete="current-password" error={fields.current} />
      <Field
        name="password"
        label="New password"
        type="password"
        minLength={12}
        autoComplete="new-password"
        help="At least 12 characters."
        error={fields.password}
      />
      <button className="button justify-self-start" disabled={pending} aria-busy={pending}>
        {pending ? "Changing" : "Change password"}
      </button>
    </form>
  );
}

export function DeleteAccountForm() {
  const { pending, fields, submit } = useSubmit();
  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const current = String(new FormData(event.currentTarget).get("current"));
        if (!confirm("Delete your account for good? This can’t be undone.")) return;
        submit<ActionResult & { ok: true }>(
          () => deleteMyAccount({ current }),
          () => location.replace("/"),
        );
      }}
    >
      <Field name="current" label="Your password" type="password" autoComplete="current-password" error={fields.current} />
      <button className="button-quiet justify-self-start text-danger" disabled={pending} aria-busy={pending}>
        {pending ? "Deleting" : "Delete my account"}
      </button>
    </form>
  );
}
