import "server-only";
import { prisma } from "./prisma";

export const ATTENDEE_STATUSES = { CONFIRMED: "Has a seat", WAITLISTED: "Waitlist", CANCELLED: "Cancelled" };
export type AttendeeStatus = keyof typeof ATTENDEE_STATUSES;

export function attendeeFilter(eventId: string, query: string, status?: AttendeeStatus) {
  const contains = { contains: query, mode: "insensitive" } as const;
  return {
    eventId,
    status,
    ...(query && { OR: [{ name: contains }, { email: contains }, { phone: contains }, { course: contains }] }),
  };
}

export async function countAttendees(eventId: string) {
  const [groups, attended] = await Promise.all([
    prisma.registration.groupBy({ by: ["status"], where: { eventId }, _count: true }),
    prisma.registration.count({ where: { eventId, attendedAt: { not: null } } }),
  ]);
  const of = (status: AttendeeStatus) => groups.find((group) => group.status === status)?._count ?? 0;
  return { CONFIRMED: of("CONFIRMED"), WAITLISTED: of("WAITLISTED"), CANCELLED: of("CANCELLED"), attended };
}
