import "server-only";
import { dropUnused } from "./images";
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
  const [person, images, projects] = await Promise.all([
    prisma.person.findUnique({ where: { id }, select: { name: true } }),
    prisma.image.findMany({ where: { uploadedById: id } }),
    prisma.project.findMany({ where: { ...mine, status: "PUBLISHED" }, select: { id: true, builders: true } }),
  ]);
  const withoutName = (builders: string) =>
    builders
      .split(",")
      .map((name) => (name.trim() === person?.name ? FORMER : name.trim()))
      .join(", ");
  await prisma.$transaction([
    prisma.registration.deleteMany({ where: { personId: id } }),
    prisma.article.deleteMany({ where: unpublished }),
    prisma.update.deleteMany({ where: unpublished }),
    prisma.project.deleteMany({ where: unpublished }),
    ...projects.map((item) =>
      prisma.project.update({ where: { id: item.id }, data: { builders: withoutName(item.builders) } }),
    ),
    prisma.article.updateMany({ where: mine, data: { author: FORMER } }),
    prisma.person.delete({ where: { id } }),
  ]);
  await dropUnused(images);
}
