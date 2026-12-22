"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { deleteBranch, saveBranch } from "@/app/admin/actions";
import { STRANDS, strandOf } from "@/lib/content";
import { useSubmit } from "./account-forms";
import { ActionButton } from "./action-button";
import { Field } from "./fields";

type Branch = { id: string; name: string; college: string; description: string | null; color: string };

export function BranchForm({ branch, colleges, color }: { branch?: Branch; colleges: string[]; color: string }) {
  const router = useRouter();
  const { pending, fields, submit } = useSubmit();
  const [strand, setStrand] = useState(branch?.color ?? color);
  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        submit(
          () => saveBranch({ id: branch?.id ?? null, values: Object.fromEntries(new FormData(form)) }),
          () => {
            toast.success(branch ? "Branch saved" : "Branch added");
            router.refresh();
          },
        );
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          name="name"
          label="Name"
          defaultValue={branch?.name}
          maxLength={60}
          placeholder="Hyderabad"
          error={fields.name}
        />
        <Field
          name="college"
          label="College"
          defaultValue={branch?.college}
          maxLength={100}
          list="colleges"
          error={fields.college}
        />
      </div>
      <datalist id="colleges">
        {colleges.map((college) => (
          <option key={college} value={college} />
        ))}
      </datalist>
      <Field
        name="description"
        label="About this branch"
        defaultValue={branch?.description ?? ""}
        maxLength={300}
        rows={2}
        optional
        error={fields.description}
      />
      <fieldset>
        <legend className="mb-2 font-semibold">Color</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(STRANDS).map(([value, { label }]) => (
            <label key={value} className="swatch" title={label}>
              <input
                type="radio"
                name="color"
                value={value}
                checked={strand === value}
                onChange={() => setStrand(value)}
                className="sr-only"
              />
              <span aria-hidden style={{ background: strandOf(value) }} />
              <span className="sr-only">{label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center gap-5">
        <button className="button" disabled={pending} aria-busy={pending}>
          {branch ? "Save branch" : "Add branch"}
        </button>
        {branch && (
          <ActionButton
            action={deleteBranch.bind(null, branch.id)}
            question={`Delete ${branch.name}, ${branch.college}?`}
            done="Branch deleted"
            className="text-button text-danger"
          >
            Delete<span className="sr-only"> {branch.name}</span>
          </ActionButton>
        )}
      </div>
    </form>
  );
}
