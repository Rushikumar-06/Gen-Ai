import "server-only";
import { randomInt } from "node:crypto";
import { cache } from "react";
import type { Event, Prisma } from "@/generated/prisma/client";
import { getPerson } from "./person";
import { prisma } from "./prisma";
import { isPastEvent, registrationState } from "./rules";

type Transaction = Prisma.TransactionClient;
type Details = {
  name: string;
  email: string;
  phone: string | null;
  course: string | null;
  answer: string | null;
  personId: string | null;
  branchId: string | null;
};
export type RegisterResult =
  | { ok: true; code: string; status: "CONFIRMED" | "WAITLISTED" }
  | { ok: false; reason: "closed" | "full" | "duplicate" | "yours" };

export const myPlaces = cache(async () => {
  const person = await getPerson();
  const rows = person
    ? await prisma.registration.findMany({
        where: { personId: person.id, status: { not: "CANCELLED" } },
        select: { eventId: true, code: true, status: true },
        orderBy: { createdAt: "desc" },
        take: 200,
      })
    : [];
  return new Map(rows.map(({ eventId, ...place }) => [eventId, place]));
});

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const newCode = () => Array.from({ length: 14 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

const lockEvent = (tx: Transaction, id: string) => tx.$queryRaw`SELECT 1 FROM "Event" WHERE "id" = ${id} FOR UPDATE`;

const confirmedCount = (db: Transaction, eventId: string) =>
  db.registration.count({ where: { eventId, status: "CONFIRMED" } });

export async function seats(event: Pick<Event, "id" | "capacity" | "waitlist" | "regMode">) {
  if (event.regMode !== "SITE" || event.capacity === null) return null;
  const left = Math.max(0, event.capacity - (await confirmedCount(prisma, event.id)));
  return { left, capacity: event.capacity, waitlist: event.waitlist };
}

export function register(eventId: string, details: Details, now = new Date()): Promise<RegisterResult> {
  return prisma.$transaction(async (tx) => {
    await lockEvent(tx, eventId);
    const event = await tx.event.findFirst({ where: { id: eventId, status: "PUBLISHED", regMode: "SITE" } });
    if (!event || registrationState(event, now) !== "OPEN") return { ok: false, reason: "closed" };

    const key = { eventId_email: { eventId, email: details.email } };
    const earlier = await tx.registration.findUnique({ where: key });
    if (earlier && earlier.status !== "CANCELLED") return { ok: false, reason: "duplicate" };
    const { personId } = details;
    if (personId && (await tx.registration.count({ where: { eventId, personId, status: { not: "CANCELLED" } } })))
      return { ok: false, reason: "yours" };

    const full = event.capacity !== null && (await confirmedCount(tx, eventId)) >= event.capacity;
    if (full && !event.waitlist) return { ok: false, reason: "full" };

    const status = full ? "WAITLISTED" : "CONFIRMED";
    const data = { ...details, status, code: newCode(), createdAt: now, attendedAt: null } as const;
    const { code } = earlier
      ? await tx.registration.update({ where: key, data })
      : await tx.registration.create({ data: { ...data, eventId } });
    return { ok: true, code, status };
  });
}

async function promote(tx: Transaction, eventId: string, now: Date) {
  const event = await tx.event.findUnique({ where: { id: eventId } });
  if (!event || isPastEvent(event, now)) return 0;
  const free = event.capacity === null ? undefined : event.capacity - (await confirmedCount(tx, eventId));
  if (free !== undefined && free <= 0) return 0;
  const next = await tx.registration.findMany({
    where: { eventId, status: "WAITLISTED" },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: free,
    select: { id: true },
  });
  if (!next.length) return 0;
  const { count } = await tx.registration.updateMany({
    where: { id: { in: next.map(({ id }) => id) } },
    data: { status: "CONFIRMED" },
  });
  return count;
}

export function fillSeats(eventId: string, now = new Date()) {
  return prisma.$transaction(async (tx) => {
    await lockEvent(tx, eventId);
    return promote(tx, eventId, now);
  });
}

export async function cancelRegistration(where: { code: string } | { id: string }, now = new Date()) {
  const found = await prisma.registration.findUnique({
    where,
    select: { id: true, eventId: true, event: { select: { title: true } } },
  });
  if (!found) return null;
  return prisma.$transaction(async (tx) => {
    await lockEvent(tx, found.eventId);
    const { count } = await tx.registration.updateMany({
      where: { id: found.id, status: { not: "CANCELLED" } },
      data: { status: "CANCELLED", attendedAt: null },
    });
    if (count) await promote(tx, found.eventId, now);
    return { title: found.event.title };
  });
}

export async function findRegistration(code: string) {
  if (!/^[2-9A-HJ-NP-Z]{14}$/.test(code)) return null;
  const registration = await prisma.registration.findUnique({ where: { code }, include: { event: true } });
  if (!registration) return null;
  const ahead =
    registration.status === "WAITLISTED"
      ? await prisma.registration.count({
          where: {
            eventId: registration.eventId,
            status: "WAITLISTED",
            createdAt: { lt: registration.createdAt },
          },
        })
      : 0;
  return { ...registration, position: ahead + 1 };
}
