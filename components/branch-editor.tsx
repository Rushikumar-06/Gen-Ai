"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { deleteBranch, saveBranch } from "@/app/admin/actions";
import { useSubmit } from "./account-forms";
import { ActionButton } from "./action-button";
import { Field } from "./fields";

type Branch = { id: string; name: string; description: string | null };

export function BranchForm({ branch }: { branch?: Branch }) {
  const router = useRouter();
  const { pending, fields, submit } = useSubmit();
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
      <Field
        name="name"
        label="Name"
        defaultValue={branch?.name}
        maxLength={60}
        placeholder="Hyderabad"
        error={fields.name}
      />
      <Field
        name="description"
        label="About this branch"
        defaultValue={branch?.description ?? ""}
        maxLength={300}
        rows={2}
        optional
        error={fields.description}
      />
      <div className="flex flex-wrap items-center gap-5">
        <button className="button" disabled={pending} aria-busy={pending}>
          {branch ? "Save branch" : "Add branch"}
        </button>
        {branch && (
          <ActionButton
            action={deleteBranch.bind(null, branch.id)}
            question={`Delete ${branch.name}?`}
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
