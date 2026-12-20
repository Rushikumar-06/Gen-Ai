import "server-only";
import { prisma } from "./prisma";

export async function imageUses(url: string) {
  const inText = { contains: url };
  const [articles, events, projects, members, settings] = await Promise.all([
    prisma.article.findMany({ where: { OR: [{ coverUrl: url }, { body: inText }] }, select: { title: true } }),
    prisma.event.findMany({ where: { posterUrl: url }, select: { title: true } }),
    prisma.project.findMany({ where: { OR: [{ coverUrl: url }, { body: inText }] }, select: { title: true } }),
    prisma.member.findMany({ where: { photoUrl: url }, select: { name: true } }),
    prisma.settings.findUnique({ where: { id: 1 } }),
  ]);
  return [
    ...[...articles, ...events, ...projects].map(({ title }) => `“${title}”`),
    ...members.map(({ name }) => `${name}’s profile`),
    ...(JSON.stringify(settings?.data ?? "").includes(url) ? ["site settings"] : []),
  ];
}
