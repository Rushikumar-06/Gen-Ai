"use client";

import { useEffect, useId, useRef, useState } from "react";
import { TRAP, type FormState } from "@/lib/form";

export function useFocusError(state: FormState) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.error)
      (
        form.current?.querySelector<HTMLElement>("[aria-invalid]") ??
        form.current?.querySelector<HTMLElement>("[role=alert]")
      )?.focus();
  }, [state]);
  return form;
}

type FieldProps = {
  name: string;
  label: string;
  state?: FormState;
  error?: string;
  help?: string;
  optional?: boolean;
  rows?: number;
  options?: React.ReactNode;
  onChange?: React.ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;
} & Omit<React.ComponentProps<"input">, "name" | "onChange">;

export function Field({
  name,
  label,
  state = {},
  error = state.fields?.[name],
  help,
  optional = false,
  rows,
  options,
  defaultValue,
  type,
  ...props
}: FieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const value = state.values?.[name] ?? defaultValue;
  const shared = {
    id,
    name,
    required: !optional,
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": [error && `${id}-error`, help && `${id}-help`].filter(Boolean).join(" ") || undefined,
  };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {options ? (
        <select key={String(value)} className="input" defaultValue={value ?? ""} {...shared} onChange={props.onChange}>
          {options}
        </select>
      ) : rows ? (
        <textarea
          rows={rows}
          className="input"
          maxLength={props.maxLength}
          placeholder={props.placeholder}
          defaultValue={value}
          {...shared}
        />
      ) : type === "password" ? (
        <span className="relative block">
          <input {...props} {...shared} type={visible ? "text" : "password"} className="input pr-18" />
          <button
            type="button"
            className="absolute inset-y-0 right-0 min-w-16 rounded-lg px-3 font-semibold text-muted hover:text-ink"
            onClick={() => setVisible(!visible)}
          >
            {visible ? "Hide" : "Show"}
            <span className="sr-only"> password</span>
          </button>
        </span>
      ) : (
        <input {...props} {...shared} type={type} className="input" defaultValue={value} />
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 font-semibold text-danger">
          {error}
        </p>
      )}
      {help && (
        <p id={`${id}-help`} className="mt-1.5 text-[0.9375rem] text-muted">
          {help}
        </p>
      )}
    </div>
  );
}

export function Trap() {
  return (
    <div aria-hidden className="absolute -left-[999rem]">
      <label>
        Leave this empty
        <input name={TRAP} tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

export function Problem({ state }: { state: FormState }) {
  return (
    <p role="alert" tabIndex={-1} className="font-semibold text-danger outline-none empty:hidden">
      {state.error}
    </p>
  );
}
