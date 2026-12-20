"use client";

import { useActionState } from "react";
import { logIn } from "../actions";

export function LoginForm() {
  const [error, action, pending] = useActionState(logIn, null);
  return (
    <form action={action} className="mt-8 grid gap-5">
      <div>
        <label htmlFor="email" className="mb-1.5 block font-semibold">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required className="input" />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block font-semibold">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="input"
        />
      </div>
      <p role="alert" className="font-semibold text-danger empty:hidden">
        {error}
      </p>
      <button className="button" disabled={pending} aria-busy={pending}>
        {pending ? "Signing in" : "Sign in"}
      </button>
    </form>
  );
}
