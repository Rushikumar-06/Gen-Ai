"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { CHECK, problems, read, TRAP, TRAPPED, type FormState } from "@/lib/form";
import { visitor, withinLimit } from "@/lib/limit";
import { getPerson } from "@/lib/person";
import { prisma } from "@/lib/prisma";
import { cancelRegistration, findRegistration, register } from "@/lib/registration";
import { isPastEvent } from "@/lib/rules";
import { messageSchema, registrationSchema } from "@/lib/validators";

const BUSY = "Something went wrong on our side. Your details weren’t sent; try again.";

export async function registerForEvent(eventId: string, _: FormState, form: FormData): Promise<FormState> {
  const values = read(form);
  if (values[TRAP]) return { error: TRAPPED, values };
  let code: string;
  try {
    if (!(await withinLimit("register", await visitor(), 80, 10)))
      return { error: "Too many registrations from this network. Wait ten minutes, then try again.", values };
    const [event, person] = await Promise.all([
      prisma.event.findUnique({ where: { id: eventId }, select: { regQuestion: true } }),
      getPerson(),
    ]);
    const parsed = registrationSchema(event?.regQuestion ?? null).safeParse(values);
    if (!parsed.success) return { error: CHECK, fields: problems(parsed.error), values };
    const result = await register(eventId, {
      ...parsed.data,
      personId: person?.id ?? null,
      branchId: person?.branchId ?? null,
    });
    if (!result.ok) {
      const errors = {
        closed: "Registration has closed.",
        full: "The last seat was just taken.",
        yours: "You already have a place at this event. It’s on your account page.",
        duplicate: "This email is already registered. Use your private link to check your place, or contact us if you lost it.",
      };
      return { error: errors[result.reason], values };
    }
    code = result.code;
  } catch (error) {
    console.error(error);
    return { error: BUSY, values };
  }
  revalidatePath("/", "layout");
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
  revalidatePath("/", "layout");
  redirect(`/registration/${code}`);
}

export async function sendMessage(_: FormState, form: FormData): Promise<FormState> {
  const values = read(form);
  if (values[TRAP]) return { error: TRAPPED, values };
  const parsed = messageSchema.safeParse(values);
  if (!parsed.success) return { error: CHECK, fields: problems(parsed.error), values };
  try {
    if (!(await withinLimit("contact", await visitor(), 40, 60)))
      return { error: "Too many messages from this network. Try again in an hour.", values };
    const person = await getPerson();
    await prisma.message.create({ data: { ...parsed.data, branchId: person?.branchId } });
  } catch (error) {
    console.error(error);
    return { error: BUSY, values };
  }
  return { sent: true };
}
