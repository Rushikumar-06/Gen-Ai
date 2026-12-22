"use client";

import { usePathname, useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { deleteMyPost, moderate, postReply, report, startThread } from "@/app/(public)/discussions/actions";
import { REPORT_REASONS } from "@/lib/content";
import type { FormState } from "@/lib/form";
import { useAction } from "./action-button";
import { Field, Problem, useFocusError } from "./fields";
import { Icon } from "./icon";
import { Menu } from "./menu";

const HELP = "Links, lists, **bold** and `code` work here.";

export function ThreadForm({
  about,
  subjects,
}: {
  about: string | null;
  subjects: { label: string; items: { value: string; title: string }[] }[];
}) {
  const [state, action, pending] = useActionState(startThread.bind(null, about), {} as FormState);
  const form = useFocusError(state);
  return (
    <form ref={form} action={action} noValidate className="grid gap-6">
      {!about && (
        <Field
          name="about"
          label="What is it about?"
          state={state}
          options={
            <>
              <option value="" disabled>
                Choose an event, hackathon or article
              </option>
              {subjects.map(({ label, items }) => (
                <optgroup key={label} label={label}>
                  {items.map(({ value, title }) => (
                    <option key={value} value={value}>
                      {title}
                    </option>
                  ))}
                </optgroup>
              ))}
            </>
          }
        />
      )}
      <Field name="title" label="Title" state={state} maxLength={150} help="Ask the question, or say what you want to talk about." />
      <Field name="body" label="Your post" state={state} rows={9} maxLength={5000} help={HELP} />
      <Problem state={state} />
      <div>
        <button className="button w-full sm:w-auto" disabled={pending} aria-busy={pending}>
          {pending ? "Posting" : "Post"}
        </button>
      </div>
    </form>
  );
}

export function ReplyForm({ threadId, children }: { threadId: string; children: React.ReactNode }) {
  const [state, action, pending] = useActionState(postReply.bind(null, threadId), {} as FormState);
  const form = useFocusError(state);
  const router = useRouter();
  useEffect(() => {
    if (state.goTo && state.goTo !== location.pathname + location.search) router.push(state.goTo);
  }, [state, router]);
  return (
    <form ref={form} action={action} noValidate className="flex items-start gap-3">
      <span className="max-sm:hidden">{children}</span>
      <div className="grid min-w-0 flex-1 gap-4">
        <Field name="body" label="Your reply" state={state} rows={4} maxLength={5000} help={HELP} />
        <Problem state={state} />
        <div className="flex items-center gap-4">
          <button className="button" disabled={pending} aria-busy={pending}>
            {pending ? "Posting" : "Reply"}
          </button>
          <span role="status" className="font-semibold text-good">
            {state.sent && !pending && "Posted"}
          </span>
        </div>
      </div>
    </form>
  );
}

export function PostMenu({
  kind,
  id,
  mine,
  moderator,
  hidden,
  locked,
}: {
  kind: "thread" | "reply";
  id: string;
  mine: boolean;
  moderator: boolean;
  hidden: boolean;
  locked?: boolean;
}) {
  const [pending, run] = useAction();
  const router = useRouter();
  const path = usePathname();
  const word = kind === "thread" ? "discussion" : "reply";
  const close = () => document.getElementById(`menu-${id}`)?.hidePopover?.();
  const item = (label: string, onClick: () => void, danger = false) => (
    <li key={label}>
      <button
        type="button"
        disabled={pending}
        className={`menu-item ${danger ? "text-danger" : ""}`}
        onClick={() => {
          close();
          onClick();
        }}
      >
        {label}
      </button>
    </li>
  );
  const decide = (label: string, decision: string, done: string) =>
    item(label, () => run(() => moderate(kind, id, decision), done));

  return (
    <Menu
      id={`menu-${id}`}
      className="icon-button -mt-1 -mr-2 text-muted"
      button={
        <>
          <Icon name="more" className="size-6 stroke-3" />
          <span className="sr-only">Options for this {word}</span>
        </>
      }
    >
      {moderator && (
        <ul>
          {hidden
            ? decide(`Show this ${word} again`, "show", "It’s visible again")
            : decide(`Hide this ${word}`, "hide", "Hidden. Only staff can see it now.")}
          {kind === "thread" &&
            (locked
              ? decide("Open to new replies", "unlock", "Open to new replies")
              : decide("Close to new replies", "lock", "Closed to new replies"))}
        </ul>
      )}
      {mine ? (
        <ul>
          {item(
            `Delete my ${word}`,
            () => {
              if (!confirm(`Delete your ${word}? This can’t be undone.`)) return;
              const after = kind === "thread" && path !== "/discussions" ? () => router.push("/discussions") : undefined;
              run(() => deleteMyPost(kind, id), "Deleted", after);
            },
            true,
          )}
        </ul>
      ) : (
        <section>
          <h2 className="px-3 pt-2 pb-1 text-sm text-muted">Report to the staff</h2>
          <ul>
            {Object.entries(REPORT_REASONS).map(([reason, label]) =>
              item(label, () => run(() => report(kind, id, { reason }), "Reported. The staff will look at it.")),
            )}
          </ul>
        </section>
      )}
    </Menu>
  );
}
