import { v2 as cloudinary } from "cloudinary";
import { getAdmin } from "@/lib/admin";
import { imageType } from "@/lib/rules";

const MAX_BYTES = 2 * 1024 * 1024;
const TOO_LARGE = "Choose an image under 2 MB.";

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(request: Request) {
  if (!(await getAdmin()))
    return fail("You're signed out. Sign in again in another tab, then retry.", 401);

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
    return fail("Image uploads need the Cloudinary keys in the site's environment settings.", 503);

  try {
    const result = await cloudinary.uploader.upload(
      `data:${type};base64,${Buffer.from(bytes).toString("base64")}`,
      { cloud_name, api_key, api_secret, folder: "genai-club", resource_type: "image" },
    );
    return Response.json({ url: result.secure_url });
  } catch (error) {
    console.error(error);
    return fail("Cloudinary didn't accept the image. Try again.", 502);
  }
}
