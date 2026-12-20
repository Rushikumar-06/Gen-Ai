"use server";

import { redirect } from "next/navigation";
import type { z } from "zod";
import { visitor, withinLimit } from "@/lib/limit";
import { prisma } from "@/lib/prisma";
import { cancelRegistration, findRegistration, register } from "@/lib/registration";
import { isPastEvent } from "@/lib/rules";
import { messageSchema, registrationSchema } from "@/lib/validators";

export type FormState = {
  sent?: boolean;
  error?: string;
  fields?: Record<string, string>;
  values?: Record<string, string>;
};

const TRAP = "leave_this_empty";

function read(form: FormData) {
  const values: Record<string, string> = {};
  for (const [key, value] of form)
    if (typeof value === "string" && !key.startsWith("$")) values[key] = value.replaceAll("\0", "").slice(0, 5000);
  return values;
}

function invalid(error: z.ZodError, values: Record<string, string>): FormState {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) fields[issue.path.join(".")] ??= issue.message;
  return { error: "Check the highlighted fields.", fields, values };
}

const BUSY = "Something went wrong on our side. Your details weren’t sent; try again.";
const TRAPPED = "This didn’t look like a real person filling in the form. Reload the page and try again.";

export async function registerForEvent(eventId: string, _: FormState, form: FormData): Promise<FormState> {
  const values = read(form);
  if (values[TRAP]) return { error: TRAPPED, values };
  let code: string;
  try {
    if (!(await withinLimit("register", await visitor(), 80, 10)))
      return { error: "Too many registrations from this network. Wait ten minutes, then try again.", values };
    const event = await prisma.event.findUnique({ where: { id: eventId }, select: { regQuestion: true } });
    const parsed = registrationSchema(event?.regQuestion ?? null).safeParse(values);
    if (!parsed.success) return invalid(parsed.error, values);
    const result = await register(eventId, parsed.data);
    if (!result.ok) {
      const errors = {
        closed: "Registration has closed.",
        full: "The last seat was just taken.",
        duplicate: "This email is already registered. Use your private link to check your place, or contact us if you lost it.",
      };
      return { error: errors[result.reason], values };
    }
    code = result.code;
  } catch (error) {
    console.error(error);
    return { error: BUSY, values };
  }
  redirect(`/registration/${code}`);
}

export async function cancelMyPlace(code: string): Promise<FormState> {
  try {
    const registration = await findRegistration(code);
    if (!registration) return { error: "This registration no longer exists." };
    if (isPastEvent(registration.event, new Date())) return { error: "This event is over." };
    await cancelRegistration({ code });
  } catch (error) {
    console.error(error);
    return { error: "Something went wrong on our side. You still have your place; try again." };
  }
  redirect(`/registration/${code}`);
}

export async function sendMessage(_: FormState, form: FormData): Promise<FormState> {
  const values = read(form);
  if (values[TRAP]) return { error: TRAPPED, values };
  const parsed = messageSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  try {
    if (!(await withinLimit("contact", await visitor(), 10, 60)))
      return { error: "Too many messages from this network. Try again in an hour.", values };
    await prisma.message.create({ data: parsed.data });
  } catch (error) {
    console.error(error);
    return { error: BUSY, values };
  }
  return { sent: true };
}
