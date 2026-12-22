"use client";

import { useActionState } from "react";
import { Field, Problem, useFocusError } from "@/components/fields";
import type { FormState } from "@/lib/form";
import { join } from "../../actions";

export function JoinForm({ token, email }: { token: string; email: string }) {
  const [state, action, pending] = useActionState(join.bind(null, token), {} as FormState);
  const form = useFocusError(state);
  return (
    <form ref={form} action={action} noValidate className="mt-8 grid gap-5">
      <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
      <Field
        name="password"
        label="Password"
        type="password"
        state={state}
        autoComplete="new-password"
        minLength={12}
        help="At least 12 characters."
      />
      <Field name="again" label="The same password again" type="password" state={state} autoComplete="new-password" />
      <Problem state={state} />
      <button className="button" disabled={pending} aria-busy={pending}>
        {pending ? "Saving" : "Save and sign in"}
      </button>
    </form>
  );
}
