"use client";

import { useActionState } from "react";
import { cancelMyPlace, registerForEvent, sendMessage } from "@/app/(public)/actions";
import type { FormState } from "@/lib/form";
import { Field, Problem, Trap, useFocusError } from "./fields";
import { Icon } from "./icon";

export type Known = { name: string; email: string } | null;

export function RegisterForm({
  eventId,
  question,
  waitlisted,
  known,
}: {
  eventId: string;
  question: string | null;
  waitlisted: boolean;
  known: Known;
}) {
  const [state, action, pending] = useActionState(registerForEvent.bind(null, eventId), {} as FormState);
  const form = useFocusError(state);
  return (
    <form ref={form} action={action} noValidate className="relative grid gap-5">
      <Field name="name" label="Full name" state={state} defaultValue={known?.name} autoComplete="name" maxLength={100} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          name="email"
          label="Email"
          type="email"
          state={state}
          defaultValue={known?.email}
          autoComplete="email"
          maxLength={200}
        />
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

export function ContactForm({ known }: { known: Known }) {
  const [state, action, pending] = useActionState(sendMessage, {} as FormState);
  const form = useFocusError(state);
  if (state.sent)
    return (
      <div role="status">
        <Icon name="check" className="draw mb-3 size-12 text-good" />
        <h2 className="heading text-2xl">Message sent</h2>
        <p className="mt-2 text-muted">It’s in the club’s inbox. Someone will reply to the email you gave.</p>
      </div>
    );
  return (
    <form ref={form} action={action} noValidate className="relative grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="name" label="Name" state={state} defaultValue={known?.name} autoComplete="name" maxLength={100} />
        <Field
          name="email"
          label="Email"
          type="email"
          state={state}
          defaultValue={known?.email}
          autoComplete="email"
          maxLength={200}
        />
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
