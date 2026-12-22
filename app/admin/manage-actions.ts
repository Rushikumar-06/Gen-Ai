"use server";

import { v2 as cloudinary } from "cloudinary";
import { revalidatePath } from "next/cache";
import { kindsOf } from "@/lib/access";
import { audit, withinReach } from "@/lib/admin";
import { fail, GONE, guarded, NOT_YOURS, rowId, type ActionResult } from "@/lib/guard";
import { imageUses } from "@/lib/images";
import type { Person } from "@/lib/person";
import { prisma } from "@/lib/prisma";
import { cancelRegistration } from "@/lib/registration";

export async function markMessage(id: string, read: boolean): Promise<ActionResult> {
  return guarded("super", async () => {
    await prisma.message.update({ where: { id: rowId.parse(id) }, data: { readAt: read ? new Date() : null } });
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

export async function deleteMessage(id: string): Promise<ActionResult> {
  return guarded("super", async (admin) => {
    const gone = await prisma.message.delete({ where: { id: rowId.parse(id) } });
    await audit(admin, "Deleted message from", gone.email);
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

const withAttendee = (id: string, run: (admin: Person) => Promise<ActionResult>): Promise<ActionResult> =>
  guarded("staff", async (admin) => {
    if (!kindsOf(admin).includes("events")) return NOT_YOURS;
    const found = await prisma.registration.count({ where: { id: rowId.parse(id), event: withinReach(admin) } });
    return found ? run(admin) : GONE;
  });

export async function markAttendance(id: string, here: boolean): Promise<ActionResult> {
  return withAttendee(id, async () => {
    const { count } = await prisma.registration.updateMany({
      where: { id, status: "CONFIRMED" },
      data: { attendedAt: here ? new Date() : null },
    });
    if (!count) return fail("This person no longer has a seat. Reload the page.");
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

export async function cancelPlace(id: string): Promise<ActionResult> {
  return withAttendee(id, async (admin) => {
    const found = await cancelRegistration({ id });
    if (!found) return GONE;
    await audit(admin, "Cancelled a place at", found.title);
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

export async function deleteRegistration(id: string): Promise<ActionResult> {
  return withAttendee(id, async (admin) => {
    const found = await cancelRegistration({ id });
    if (!found) return GONE;
    await prisma.registration.delete({ where: { id } });
    await audit(admin, "Deleted a registration for", found.title);
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

export async function deleteImage(id: string): Promise<ActionResult> {
  return guarded("super", async (admin) => {
    const image = await prisma.image.findUnique({ where: { id: rowId.parse(id) } });
    if (!image) return GONE;
    const uses = await imageUses(image.url);
    if (uses.length) return fail(`Still used in ${uses.join(", ")}. Remove it there first.`);
    const options = {
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      invalidate: true,
    };
    try {
      await cloudinary.uploader.destroy(image.publicId, options);
    } catch (error) {
      console.error(error);
      return fail("Cloudinary didn’t delete the image. Try again.");
    }
    await prisma.image.delete({ where: { id } });
    await audit(admin, "Deleted image", image.name);
    revalidatePath("/admin/images");
    return { ok: true };
  });
}
