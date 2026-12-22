import { v2 as cloudinary } from "cloudinary";
import { isStaff } from "@/lib/access";
import { getAdmin } from "@/lib/admin";
import { withinLimit } from "@/lib/limit";
import { getPerson } from "@/lib/person";
import { prisma } from "@/lib/prisma";
import { imageType } from "@/lib/rules";

const MAX_BYTES = 2 * 1024 * 1024;
const SIGNED_OUT = "You’re signed out. Sign in again in another tab, then retry.";
const STUDENT_UPLOADS = 10;
const TOO_LARGE = "Choose an image under 2 MB.";

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function GET() {
  if (!(await getAdmin())) return fail(SIGNED_OUT, 401);
  const images = await prisma.image.findMany({
    where: { OR: [{ uploadedById: null }, { uploadedBy: { role: { not: "STUDENT" } } }] },
    orderBy: { createdAt: "desc" },
    take: 60,
  });
  return Response.json(images.map(({ url, name, width, height }) => ({ url, name, width, height })));
}

export async function POST(request: Request) {
  const person = await getPerson();
  if (!person) return fail(SIGNED_OUT, 401);

  if (Number(request.headers.get("content-length")) > MAX_BYTES + 10_000)
    return fail(TOO_LARGE, 413);

  const file = (await request.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return fail("Choose an image to upload.", 400);
  if (file.size > MAX_BYTES) return fail(TOO_LARGE, 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = imageType(bytes);
  if (!type) return fail("Choose a JPG, PNG or WebP image.", 415);

  const {
    CLOUDINARY_CLOUD_NAME: cloud_name,
    CLOUDINARY_API_KEY: api_key,
    CLOUDINARY_API_SECRET: api_secret,
  } = process.env;
  if (!cloud_name || !api_key || !api_secret)
    return fail("Image uploads need the Cloudinary keys in the site’s environment settings.", 503);

  if (!isStaff(person) && !(await withinLimit("upload", person.id, STUDENT_UPLOADS, 24 * 60)))
    return fail(`You’ve uploaded ${STUDENT_UPLOADS} images today. Upload the rest tomorrow.`, 429);

  try {
    const result = await cloudinary.uploader.upload(
      `data:${type};base64,${Buffer.from(bytes).toString("base64")}`,
      { cloud_name, api_key, api_secret, folder: "genai-club", resource_type: "image" },
    );
    const { secure_url: url, public_id: publicId, width, height } = result;
    const image = { url, publicId, name: file.name.slice(0, 200) || "Image", width, height, uploadedById: person.id };
    await prisma.image.create({ data: image });
    return Response.json({ url, name: image.name, width, height });
  } catch (error) {
    console.error(error);
    return fail("The image couldn’t be saved. Try again.", 502);
  }
}
