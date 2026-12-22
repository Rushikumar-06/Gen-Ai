import "server-only";
import { decode } from "next-auth/jwt";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { prisma } from "./prisma";

const SESSION_COOKIES = ["__Secure-authjs.session-token", "authjs.session-token"];

async function readSession() {
  const jar = await cookies();
  const salt = SESSION_COOKIES.find((name) => jar.has(name));
  if (!salt) return null;
  return decode({ token: jar.get(salt)?.value, salt, secret: process.env.AUTH_SECRET ?? "" }).catch(() => null);
}

export const getPerson = cache(async () => {
  const session = await readSession();
  if (!session?.sub || typeof session.version !== "number") return null;
  return prisma.person.findUnique({
    where: { id: session.sub, sessionVersion: session.version, suspendedAt: null },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      branchId: true,
      canInvite: true,
      branch: { select: { slug: true, name: true, college: true, color: true } },
      profile: { select: { handle: true, isPublic: true } },
    },
  });
});
export type Person = NonNullable<Awaited<ReturnType<typeof getPerson>>>;

export const signInHref = (next: string) => `/sign-in?next=${encodeURIComponent(next)}`;

export async function requirePerson(next: string) {
  return (await getPerson()) ?? redirect(signInHref(next));
}
