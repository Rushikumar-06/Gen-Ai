"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  deletePerson,
  invite,
  placePerson,
  resetLink,
  suspend,
  type LinkResult,
} from "@/app/admin/people-actions";
import { needsBranch, roleLabel, STAFF_ROLES, type Role, type StaffRole } from "@/lib/access";
import { useSubmit } from "./account-forms";
import { ActionButton, useAction } from "./action-button";
import { BranchOptions } from "./branch-options";
import { CopyButton } from "./copy-button";
import { Field } from "./fields";

type Choice = { id: string; name: string; college: string };
type Link = LinkResult & { ok: true };

function OneTimeLink({ link, name, life }: { link: Link; name: string; life: string }) {
  const body = `Hi ${name},\n\nUse this link to set your password. It works once, for ${life}.\n\n${link.url}\n`;
  return (
    <div role="status" className="card-pop rounded-xl bg-good-soft p-5">
      <p className="font-semibold">
        Send this to {name} at {link.email}. It works once, for {life}, and won’t be shown again.
      </p>
      <p className="mt-2 mb-3 font-mono text-sm break-all">{link.url}</p>
      <div className="flex flex-wrap gap-2.5">
        <CopyButton text={link.url}>Copy link</CopyButton>
        <a
          className="button-quiet px-4"
          href={`mailto:${encodeURIComponent(link.email).replace("%40", "@")}?subject=${encodeURIComponent("Set your password")}&body=${encodeURIComponent(body)}`}
        >
          Open in email
        </a>
      </div>
    </div>
  );
}

const BranchField = ({
  role,
  branches,
  value,
  error,
}: {
  role: Role;
  branches: Choice[];
  value: string;
  error?: string;
}) =>
  role === "SUPER_ADMIN" ? null : (
    <Field
      name="branchId"
      label="Branch"
      defaultValue={value}
      error={error}
      help={role === "CONTENT_MANAGER" ? "Leave it on All branches for someone who looks after club-wide posts." : undefined}
      options={
        <>
          <option value="" disabled={needsBranch(role)}>
            {needsBranch(role) ? "Choose a branch" : "All branches"}
          </option>
          <BranchOptions branches={branches} />
        </>
      }
    />
  );

export function InviteForm({ branches, only, at = "" }: { branches: Choice[]; only?: Choice; at?: string }) {
  const router = useRouter();
  const { pending, fields, submit } = useSubmit();
  const [role, setRole] = useState<StaffRole>("CONTENT_MANAGER");
  const [sent, setSent] = useState<{ link: Link; name: string } | null>(null);
  return (
    <div className="grid gap-5">
      <form
        noValidate
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const values = { role, branchId: only?.id, ...Object.fromEntries(new FormData(form)) };
          submit<Link>(
            () => invite(values),
            (link) => {
              setSent({ link, name: String(new FormData(form).get("name")) });
              form.reset();
              setRole("CONTENT_MANAGER");
              router.refresh();
            },
          );
        }}
      >
        <Field name="name" label="Name" maxLength={100} error={fields.name} />
        <Field name="email" label="Email" type="email" maxLength={200} error={fields.email} />
        {only ? (
          <p className="text-muted">
            They’ll be a Content Manager for {only.name}: articles, updates, submissions and discussions.
          </p>
        ) : (
          <>
            <fieldset>
              <legend className="mb-1.5 font-semibold">Role</legend>
              {(Object.keys(STAFF_ROLES) as StaffRole[]).reverse().map((value) => (
                <label key={value} className="flex min-h-11 items-start gap-3 py-2">
                  <input
                    type="radio"
                    name="role"
                    value={value}
                    checked={role === value}
                    onChange={() => setRole(value)}
                    className="mt-0.5 size-5 accent-accent"
                  />
                  <span>
                    <span className="block font-semibold">{STAFF_ROLES[value].label}</span>
                    <span className="text-muted">{STAFF_ROLES[value].note}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <BranchField key={`${role}-${at}`} role={role} branches={branches} value={at} error={fields.branchId} />
          </>
        )}
        <button className="button justify-self-start" disabled={pending} aria-busy={pending}>
          {pending ? "Making the link" : "Make an invite link"}
        </button>
      </form>
      {sent && <OneTimeLink {...sent} life="three days" />}
    </div>
  );
}

export function PersonControls({
  person,
  branches,
}: {
  person: { id: string; name: string; role: Role; branchId: string | null; canInvite: boolean; suspended: boolean };
  branches?: Choice[];
}) {
  const { id, name, suspended } = person;
  const [busy, run] = useAction();
  const { pending, submit } = useSubmit();
  const [role, setRole] = useState(person.role);
  const [link, setLink] = useState<Link | null>(null);
  const student = person.role === "STUDENT";
  const word = student ? "account" : "access";
  return (
    <div className="grid gap-5 pt-3 pb-2">
      {branches && !student && (
        <form
          className="grid items-end gap-4 sm:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]"
          onSubmit={(event) => {
            event.preventDefault();
            const values = Object.fromEntries(new FormData(event.currentTarget));
            const text = `${roleLabel(role)} can do this: ${role === "STUDENT" ? "post like any other student" : STAFF_ROLES[role].note.toLowerCase()}. Save it for ${name}?`;
            if (role !== person.role && !confirm(text)) return;
            run(() => placePerson(id, { ...values, canInvite: values.canInvite === "on" }), "Role saved");
          }}
        >
          <Field
            name="role"
            label="Role"
            defaultValue={person.role}
            onChange={(event) => setRole(event.target.value as Role)}
            options={
              <>
                {Object.entries(STAFF_ROLES).map(([value, { label }]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
                <option value="STUDENT">Student</option>
              </>
            }
          />
          <BranchField key={role} role={role} branches={branches} value={person.branchId ?? ""} />
          {role === "BRANCH_PRESIDENT" && (
            <label className="flex min-h-11 items-center gap-3 font-semibold">
              <input type="checkbox" name="canInvite" defaultChecked={person.canInvite} className="size-5 accent-accent" />
              May invite Content Managers
            </label>
          )}
          <button className="button justify-self-start" disabled={busy} aria-busy={busy}>
            Save role
          </button>
        </form>
      )}
      <div className="flex flex-wrap items-center gap-x-6">
        <button
          type="button"
          className="text-button"
          disabled={pending}
          onClick={() => submit<Link>(() => resetLink(id), setLink)}
        >
          Make a password link<span className="sr-only"> for {name}</span>
        </button>
        <ActionButton
          action={suspend.bind(null, id, !suspended)}
          question={
            suspended
              ? undefined
              : `Suspend ${name}? They’re signed out straight away and can’t sign in or post until you lift it.`
          }
          done={suspended ? `${name} can sign in again` : `${name} is suspended`}
        >
          {suspended ? "Lift the suspension" : "Suspend"}
          <span className="sr-only"> of {name}</span>
        </ActionButton>
        {branches && (
          <ActionButton
            action={deletePerson.bind(null, id)}
            question={`Delete ${name}’s ${word}? Their profile, event places and unpublished work go too. This can’t be undone.`}
            done={`Deleted ${name}`}
            className="text-button text-danger"
          >
            Delete<span className="sr-only"> {name}</span>
          </ActionButton>
        )}
      </div>
      {link && <OneTimeLink link={link} name={name} life="one day" />}
    </div>
  );
}
