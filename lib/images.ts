import "server-only";
import { v2 as cloudinary } from "cloudinary";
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

export async function destroyImage({ id, publicId }: { id: string; publicId: string }) {
  const options = {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    invalidate: true,
  };
  await cloudinary.uploader.destroy(publicId, options);
  await prisma.image.delete({ where: { id } });
}

export async function dropUnused(images: { id: string; publicId: string; url: string }[]) {
  for (const image of images) {
    try {
      if ((await imageUses(image.url)).length === 0) await destroyImage(image);
    } catch (error) {
      console.error(error);
    }
  }
}

export async function dropCover(url: string | null | undefined, uploadedById: string) {
  if (url) await dropUnused(await prisma.image.findMany({ where: { url, uploadedById } }));
}
