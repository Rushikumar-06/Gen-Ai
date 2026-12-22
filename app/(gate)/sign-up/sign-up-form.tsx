"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Avatar } from "@/components/avatar";
import { BranchOptions } from "@/components/branch-options";
import { Field, Problem, Trap, useFocusError } from "@/components/fields";
import type { FormState } from "@/lib/form";
import { signUp } from "../actions";

type Choice = { id: string; name: string };

export function SignUpForm({
  next,
  chosen,
  branches,
  privacy,
}: {
  next: string | null;
  chosen?: string;
  branches: Choice[];
  privacy: boolean;
}) {
  const [state, action, pending] = useActionState(signUp.bind(null, next), {} as FormState);
  const form = useFocusError(state);
  const [card, setCard] = useState({ name: "", branchId: chosen ?? "" });
  const branch = branches.find(({ id }) => id === card.branchId);
  const name = card.name.trim();

  return (
    <form
      ref={form}
      action={action}
      noValidate
      onChange={(event) => {
        const values = new FormData(event.currentTarget);
        setCard({ name: String(values.get("name")), branchId: String(values.get("branchId")) });
      }}
      className="relative mt-8 grid gap-5"
    >
      <Field name="name" label="Full name" state={state} autoComplete="name" maxLength={100} />
      <Field name="email" label="Email" type="email" state={state} autoComplete="email" maxLength={200} />
      <Field
        name="password"
        label="Password"
        type="password"
        state={state}
        autoComplete="new-password"
        minLength={6}
        help="At least 6 characters."
      />
      <Field name="again" label="Confirm password" type="password" state={state} autoComplete="new-password" />
      <Field
        name="branchId"
        label="Your branch"
        state={state}
        defaultValue={chosen}
        help="Your articles, discussions and profile will show it. You can change it later."
        options={
          <>
            <option value="" disabled>
              Choose your branch
            </option>
            <BranchOptions branches={branches} />
          </>
        }
      />
      {name && branch && (
        <p className="card-pop flex items-center gap-3 rounded-lg bg-sunken px-4 py-3">
          <Avatar name={name} size={40} />
          <span className="min-w-0">
            <span className="block truncate font-semibold">{name}</span>
            <span className="block truncate text-[0.9375rem] text-muted">
              {branch.name}
            </span>
          </span>
        </p>
      )}
      <Trap />
      <Problem state={state} />
      <button className="button" disabled={pending} aria-busy={pending}>
        {pending ? "Making your account" : "Create account"}
      </button>
      {privacy && (
        <p className="text-[0.9375rem] text-muted">
          <Link href="/privacy" className="link">
            How we use your details
          </Link>
        </p>
      )}
    </form>
  );
}
