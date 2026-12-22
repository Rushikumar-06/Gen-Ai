import type { z } from "zod";

export type FormState = {
  sent?: boolean;
  goTo?: string;
  error?: string;
  fields?: Record<string, string>;
  values?: Record<string, string>;
};

export const TRAP = "leave_this_empty";
export const TRAPPED = "This didn’t look like a real person filling in the form. Reload the page and try again.";
export const CHECK = "Check the highlighted fields.";

export function read(form: FormData, max = 5000) {
  const values: Record<string, string> = {};
  for (const [key, value] of form)
    if (typeof value === "string" && !key.startsWith("$")) values[key] = value.replaceAll("\0", "").slice(0, max);
  return values;
}

export function problems(error: z.ZodError) {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) fields[issue.path.join(".")] ??= issue.message;
  return fields;
}

export const localPath = (value: unknown) =>
  typeof value === "string" && /^\/(?![/\\])[^\s\\]*$/.test(value) ? value : null;
