import "server-only";
import { prisma } from "./prisma";
import { FORMER } from "./queries";
import { cancelRegistration } from "./registration";

export async function eraseAccount(id: string) {
  const places = await prisma.registration.findMany({
    where: { personId: id, status: { not: "CANCELLED" }, event: { startAt: { gt: new Date() } } },
    select: { id: true },
  });
  for (const place of places) await cancelRegistration({ id: place.id });
  const mine = { submittedById: id };
  const unpublished = { ...mine, status: { not: "PUBLISHED" as const } };
  await prisma.$transaction([
    prisma.registration.deleteMany({ where: { personId: id } }),
    prisma.article.deleteMany({ where: unpublished }),
    prisma.update.deleteMany({ where: unpublished }),
    prisma.article.updateMany({ where: mine, data: { author: FORMER } }),
    prisma.person.delete({ where: { id } }),
  ]);
}
