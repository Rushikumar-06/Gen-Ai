"use client";

import { useRouter } from "next/navigation";
import { useId, useState, ViewTransition } from "react";
import { deleteCategory, orderCategories, saveCategory } from "@/app/admin/actions";
import { CATEGORY_KINDS, type CategoryKind } from "@/lib/content";
import { useAction } from "./action-button";
import { MoveButtons } from "./move-buttons";
import { Empty } from "./ui";

type Category = { id: string; name: string; used: number; fixed: boolean };

export function CategoryList({ kind, categories }: { kind: CategoryKind; categories: Category[] }) {
  const router = useRouter();
  const [pending, run] = useAction();
  const [open, setOpen] = useState<{ id: string; to: "rename" | "delete" } | null>(null);
  const { one, many } = CATEGORY_KINDS[kind];

  const close = () => {
    setOpen(null);
    router.refresh();
  };
  const move = (from: number, to: number) => {
    const ids = categories.map(({ id }) => id);
    ids.splice(to, 0, ...ids.splice(from, 1));
    run(() => orderCategories(kind, ids), "Order saved");
  };

  if (categories.length === 0) return <Empty icon="tag">No categories yet. Add the first one.</Empty>;
  return (
    <ul className="list">
      {categories.map((category, i) => {
        const { id, name, used, fixed } = category;
        const mode = open?.id === id ? open.to : null;
        return (
          <ViewTransition key={id} update="row" default="none">
            <li className="sm:px-6!">
              {mode === "rename" ? (
                <RenameForm
                  name={name}
                  busy={pending}
                  onSave={(value) => run(() => saveCategory({ id, kind, values: { name: value } }), "Category renamed", close)}
                  onCancel={() => setOpen(null)}
                />
              ) : mode === "delete" ? (
                <DeleteForm
                  category={category}
                  others={categories.filter((other) => other.id !== id)}
                  uses={`${used} ${used === 1 ? one : many.toLowerCase()}`}
                  busy={pending}
                  onDelete={(moveTo) => run(() => deleteCategory(id, moveTo), "Category deleted", close)}
                  onCancel={() => setOpen(null)}
                />
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                  <div className="min-w-0 flex-1 basis-40">
                    <h2 className="heading text-lg break-words">{name}</h2>
                    <p className="text-[0.9375rem] text-muted">
                      {used ? `${used} ${used === 1 ? one : many.toLowerCase()}` : "Not used yet"}
                      {fixed && ", needed by the home page"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-5">
                    <MoveButtons
                      label={name}
                      index={i}
                      count={categories.length}
                      disabled={pending}
                      onMove={(to) => move(i, to)}
                    />
                    <button type="button" className="text-button" onClick={() => setOpen({ id, to: "rename" })}>
                      Rename<span className="sr-only"> {name}</span>
                    </button>
                    {!fixed && (
                      <button
                        type="button"
                        className="text-button text-danger"
                        onClick={() => setOpen({ id, to: "delete" })}
                      >
                        Delete<span className="sr-only"> {name}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </li>
          </ViewTransition>
        );
      })}
    </ul>
  );
}

function RenameForm({
  name,
  busy,
  onSave,
  onCancel,
}: {
  name: string;
  busy: boolean;
  onSave: (name: string) => void;
  onCancel: () => void;
}) {
  const id = useId();
  const [value, setValue] = useState(name);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSave(value);
      }}
    >
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        New name for {name}
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id={id}
          className="input min-w-0 flex-1 basis-48"
          value={value}
          maxLength={40}
          required
          autoFocus
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => event.key === "Escape" && onCancel()}
        />
        <button className="button" disabled={busy || !value.trim() || value.trim() === name}>
          Save
        </button>
        <button type="button" className="button-quiet" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function DeleteForm({
  category,
  others,
  uses,
  busy,
  onDelete,
  onCancel,
}: {
  category: Category;
  others: Category[];
  uses: string;
  busy: boolean;
  onDelete: (moveTo: string | null) => void;
  onCancel: () => void;
}) {
  const id = useId();
  const { name, used } = category;
  const [moveTo, setMoveTo] = useState("");
  const stuck = used > 0 && others.length === 0;
  return (
    <form
      role="group"
      aria-label={`Delete ${name}`}
      onSubmit={(event) => {
        event.preventDefault();
        onDelete(used ? moveTo : null);
      }}
    >
      <p className="heading text-lg break-words">Delete “{name}”?</p>
      {stuck ? (
        <p className="mt-1 text-muted">It holds {uses}. Add another category first, so there’s somewhere to move them.</p>
      ) : used > 0 ? (
        <>
          <label htmlFor={id} className="mt-1 mb-2 block text-muted">
            It holds {uses}. Choose where to move {used === 1 ? "it" : "them"}:
          </label>
          <select
            id={id}
            className="input max-w-xs"
            value={moveTo}
            required
            autoFocus
            onChange={(event) => setMoveTo(event.target.value)}
          >
            <option value="" disabled>
              Choose a category
            </option>
            {others.map((other) => (
              <option key={other.id} value={other.id}>
                {other.name}
              </option>
            ))}
          </select>
        </>
      ) : (
        <p className="mt-1 text-muted">Nothing uses it.</p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {!stuck && (
          <button className="button enabled:bg-danger! enabled:text-bg!" disabled={busy || (used > 0 && !moveTo)}>
            {used > 0 ? "Move and delete" : "Delete"}
          </button>
        )}
        <button type="button" className="button-quiet" autoFocus={used === 0 || stuck} onClick={onCancel}>
          Keep it
        </button>
      </div>
    </form>
  );
}

export function AddCategory({ kind }: { kind: CategoryKind }) {
  const id = useId();
  const router = useRouter();
  const [pending, run] = useAction();
  const [name, setName] = useState("");
  return (
    <form
      className="panel"
      onSubmit={(event) => {
        event.preventDefault();
        run(() => saveCategory({ id: null, kind, values: { name } }), "Category added", () => {
          setName("");
          router.refresh();
        });
      }}
    >
      <h2 className="heading mb-4 text-xl">Add a category</h2>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        Name
      </label>
      <input
        id={id}
        className="input"
        value={name}
        maxLength={40}
        required
        onChange={(event) => setName(event.target.value)}
      />
      <p className="mt-1.5 text-[0.9375rem] text-muted">
        For {CATEGORY_KINDS[kind].many.toLowerCase()}. It goes to the end of the list.
      </p>
      <button className="button mt-5" disabled={pending || !name.trim()}>
        Add category
      </button>
    </form>
  );
}
