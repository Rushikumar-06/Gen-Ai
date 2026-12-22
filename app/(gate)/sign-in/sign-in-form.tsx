"use client";

import { useActionState } from "react";
import { Field, Problem, useFocusError } from "@/components/fields";
import type { FormState } from "@/lib/form";
import { logIn } from "../actions";

export function SignInForm({ next }: { next: string | null }) {
  const [state, action, pending] = useActionState(logIn.bind(null, next), {} as FormState);
  const form = useFocusError(state);
  return (
    <form ref={form} action={action} className="mt-8 grid gap-5">
      <Field name="email" label="Email" type="email" state={state} autoComplete="username" />
      <Field name="password" label="Password" type="password" autoComplete="current-password" />
      <Problem state={state} />
      <button className="button" disabled={pending} aria-busy={pending}>
        {pending ? "Signing in" : "Sign in"}
      </button>
    </form>
  );
}
