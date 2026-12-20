"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteCategory, orderCategories, saveCategory, type ActionResult } from "@/app/admin/actions";
import { colorOf, COLORS, type CategoryKind } from "@/lib/content";
import { MoveButtons } from "./move-buttons";

type Category = { id: string; name: string; color: string };

export function CategoryEditor({
  kind,
  title,
  categories,
}: {
  kind: CategoryKind;
  title: string;
  categories: Category[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const run = (action: () => Promise<ActionResult>, done: string, after?: () => void) =>
    startTransition(async () => {
      const result = await action().catch(() => null);
      if (!result?.ok) {
        toast.error(result?.error ?? "Couldn't reach the server. Nothing was changed.");
        return;
      }
      toast.success(done);
      after?.();
      router.refresh();
    });

  const move = (from: number, to: number) => {
    const ids = categories.map(({ id }) => id);
    ids.splice(to, 0, ...ids.splice(from, 1));
    run(() => orderCategories(kind, ids), "Order saved");
  };

  return (
    <section>
      <h2 className="mb-4 text-2xl font-bold">{title}</h2>
      <ul>
        {categories.map((category, i) => (
          <li
            key={category.id}
            className="flex flex-wrap items-end justify-between gap-4 border-t border-line py-4"
          >
            <CategoryFields
              key={`${category.name}-${category.color}`}
              category={category}
              busy={pending}
              submit="Save"
              onSave={(values) => run(() => saveCategory({ id: category.id, kind, values }), "Category saved")}
            />
            <div className="flex items-center gap-4">
              <MoveButtons
                label={category.name}
                index={i}
                count={categories.length}
                disabled={pending}
                onMove={(to) => move(i, to)}
              />
              <button
                type="button"
                disabled={pending}
                className="min-h-11 font-semibold text-danger underline underline-offset-4"
                onClick={() => {
                  if (confirm(`Delete “${category.name}”?`))
                    run(() => deleteCategory(category.id), "Category deleted");
                }}
              >
                Delete<span className="sr-only"> {category.name}</span>
              </button>
            </div>
          </li>
        ))}
      </ul>
      <div className="border-t border-line pt-4">
        <CategoryFields
          key={categories.length}
          category={{ id: "", name: "", color: "blue" }}
          busy={pending}
          submit="Add"
          onSave={(values) => run(() => saveCategory({ id: null, kind, values }), "Category added")}
        />
      </div>
    </section>
  );
}

function CategoryFields({
  category,
  busy,
  submit,
  onSave,
}: {
  category: Category;
  busy: boolean;
  submit: string;
  onSave: (values: { name: string; color: string }) => void;
}) {
  const id = useId();
  const [name, setName] = useState(category.name);
  const [color, setColor] = useState(category.color);
  const changed = name.trim() !== category.name || color !== category.color;
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        onSave({ name, color });
      }}
    >
      <div>
        <label htmlFor={`${id}-name`} className="mb-1.5 block font-semibold">
          {category.id ? "Name" : "New name"}
        </label>
        <input
          id={`${id}-name`}
          className="input w-56"
          value={name}
          maxLength={40}
          required
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <div>
        <label htmlFor={`${id}-color`} className="mb-1.5 block font-semibold">
          Color
        </label>
        <span className="flex items-center gap-2">
          <select
            id={`${id}-color`}
            className="input w-32"
            value={color}
            onChange={(event) => setColor(event.target.value)}
          >
            {Object.entries(COLORS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <span aria-hidden className="size-6 rounded-sm" style={{ background: colorOf(color).ground }} />
        </span>
      </div>
      <button className="button" disabled={busy || !name.trim() || (!!category.id && !changed)}>
        {submit}
      </button>
    </form>
  );
}
