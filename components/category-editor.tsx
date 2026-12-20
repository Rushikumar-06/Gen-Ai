"use client";

import { useId, useState, ViewTransition } from "react";
import { deleteCategory, orderCategories, saveCategory } from "@/app/admin/actions";
import { colorOf, COLORS, type CategoryKind } from "@/lib/content";
import { useAction } from "./action-button";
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
  const [pending, run] = useAction();

  const move = (from: number, to: number) => {
    const ids = categories.map(({ id }) => id);
    ids.splice(to, 0, ...ids.splice(from, 1));
    run(() => orderCategories(kind, ids), "Order saved");
  };

  return (
    <section>
      <h2 className="title mb-4 text-3xl">{title}</h2>
      <div className="list">
        <ul className="divide-y">
          {categories.map((category, i) => (
            <ViewTransition key={category.id} update="row" default="none">
              <li
                className="flex flex-wrap items-end justify-between gap-4 px-5 py-4 sm:px-6"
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
                    className="text-button text-danger"
                    onClick={() => {
                      if (confirm(`Delete “${category.name}”?`))
                        run(() => deleteCategory(category.id), "Category deleted");
                    }}
                  >
                    Delete<span className="sr-only"> {category.name}</span>
                  </button>
                </div>
              </li>
            </ViewTransition>
          ))}
        </ul>
        <div className="rounded-b-[0.8rem] border-t bg-sunken/50 px-5 py-5 sm:px-6">
          <CategoryFields
            key={categories.length}
            category={{ id: "", name: "", color: "blue" }}
            busy={pending}
            submit="Add"
            onSave={(values) => run(() => saveCategory({ id: null, kind, values }), "Category added")}
          />
        </div>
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
          Label color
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
          <span aria-hidden className="size-5 rounded-full" style={{ background: colorOf(color) }} />
        </span>
      </div>
      <button className="button-quiet" disabled={busy || !name.trim() || (!!category.id && !changed)}>
        {submit}
      </button>
    </form>
  );
}
