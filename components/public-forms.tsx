"use client";

import { useActionState, useEffect, useRef } from "react";
import { cancelMyPlace, registerForEvent, sendMessage, type FormState } from "@/app/(public)/actions";
import { Icon } from "./icon";

function useFocusError(state: FormState) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.error)
      (form.current?.querySelector<HTMLElement>("[aria-invalid]") ?? form.current?.querySelector<HTMLElement>("[role=alert]"))?.focus();
  }, [state]);
  return form;
}

function Field({
  name,
  label,
  state,
  optional = false,
  rows,
  ...props
}: {
  name: string;
  label: string;
  state: FormState;
  optional?: boolean;
  rows?: number;
} & Omit<React.ComponentProps<"input">, "name">) {
  const error = state.fields?.[name];
  const shared = {
    id: name,
    name,
    defaultValue: state.values?.[name],
    required: !optional,
    className: "input",
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": error ? `${name}-error` : undefined,
  };
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block font-semibold">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {rows ? (
        <textarea rows={rows} maxLength={props.maxLength} {...shared} />
      ) : (
        <input {...props} {...shared} />
      )}
      {error && (
        <p id={`${name}-error`} className="mt-1.5 font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function Trap() {
  return (
    <div aria-hidden className="absolute -left-[999rem]">
      <label>
        Leave this empty
        <input name="leave_this_empty" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

function Problem({ state }: { state: FormState }) {
  return (
    <p role="alert" tabIndex={-1} className="font-semibold text-danger outline-none empty:hidden">
      {state.error}
    </p>
  );
}

export function RegisterForm({
  eventId,
  question,
  waitlisted,
}: {
  eventId: string;
  question: string | null;
  waitlisted: boolean;
}) {
  const [state, action, pending] = useActionState(registerForEvent.bind(null, eventId), {});
  const form = useFocusError(state);
  return (
    <form ref={form} action={action} noValidate className="relative grid gap-5">
      <Field name="name" label="Full name" state={state} autoComplete="name" maxLength={100} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="email" label="Email" type="email" state={state} autoComplete="email" maxLength={200} />
        <Field name="phone" label="Phone" type="tel" state={state} autoComplete="tel" maxLength={20} optional />
      </div>
      <Field name="course" label="Course and year" state={state} maxLength={100} optional />
      {question && <Field name="answer" label={question} state={state} maxLength={500} />}
      <Trap />
      <Problem state={state} />
      <div>
        <button className="button w-full sm:w-auto" disabled={pending} aria-busy={pending}>
          {pending ? "Sending" : waitlisted ? "Join the waitlist" : "Register"}
        </button>
      </div>
    </form>
  );
}

export function CancelForm({ code }: { code: string }) {
  const [state, action, pending] = useActionState(cancelMyPlace.bind(null, code), {} as FormState);
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!confirm("Cancel your place? Someone on the waitlist may get it straight away.")) event.preventDefault();
      }}
      className="grid justify-items-start gap-2"
    >
      <button className="button-quiet text-danger" disabled={pending} aria-busy={pending}>
        {pending ? "Cancelling" : "Cancel my place"}
      </button>
      <Problem state={state} />
    </form>
  );
}

export function ContactForm() {
  const [state, action, pending] = useActionState(sendMessage, {});
  const form = useFocusError(state);
  if (state.sent)
    return (
      <div role="status" className="lift">
        <Icon name="check" className="draw mb-3 size-12 text-good" />
        <h2 className="heading text-2xl">Message sent</h2>
        <p className="mt-2 text-muted">It’s in the club’s inbox. Someone will reply to the email you gave.</p>
      </div>
    );
  return (
    <form ref={form} action={action} noValidate className="relative grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="name" label="Name" state={state} autoComplete="name" maxLength={100} />
        <Field name="email" label="Email" type="email" state={state} autoComplete="email" maxLength={200} />
      </div>
      <Field name="body" label="Message" state={state} rows={7} maxLength={4000} />
      <Trap />
      <Problem state={state} />
      <div>
        <button className="button w-full sm:w-auto" disabled={pending} aria-busy={pending}>
          {pending ? "Sending" : "Send message"}
        </button>
      </div>
    </form>
  );
}
