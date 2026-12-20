"use client";

import { useActionState } from "react";
import { join } from "../../people-actions";

export function JoinForm({ token, email }: { token: string; email: string }) {
  const [error, action, pending] = useActionState(join.bind(null, token), null);
  return (
    <form action={action} className="mt-8 grid gap-5">
      <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
      <div>
        <label htmlFor="password" className="mb-1.5 block font-semibold">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={12}
          required
          aria-describedby="password-help"
          className="input"
        />
        <p id="password-help" className="mt-1.5 text-muted">
          At least 12 characters.
        </p>
      </div>
      <div>
        <label htmlFor="again" className="mb-1.5 block font-semibold">
          The same password again
        </label>
        <input id="again" name="again" type="password" autoComplete="new-password" required className="input" />
      </div>
      <p role="alert" className="font-semibold text-danger empty:hidden">
        {error}
      </p>
      <button className="button" disabled={pending} aria-busy={pending}>
        {pending ? "Saving" : "Save and sign in"}
      </button>
    </form>
  );
}
