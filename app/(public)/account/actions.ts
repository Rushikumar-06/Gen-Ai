"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { CHECK } from "@/lib/form";
import { fail, guarded, invalid, isCode, type Failure } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/rules";
import { profileSchema } from "@/lib/validators";

async function freeHandle(name: string, personId: string) {
  const handle = slugify(name).slice(0, 34).replace(/-+$/, "");
  const taken = handle && (await prisma.profile.count({ where: { handle, personId: { not: personId } } }));
  return handle && !taken ? handle : `${handle || "student"}-${randomBytes(2).toString("hex")}`;
}

export async function saveProfile(input: {
  isPublic: boolean;
  values: unknown;
}): Promise<{ ok: true; handle: string } | Failure> {
  return guarded("person", async (person) => {
    const isPublic = z.boolean().parse(input.isPublic);
    const parsed = profileSchema.safeParse(input.values);
    if (!parsed.success) return invalid(parsed.error);
    const data = { ...parsed.data, handle: parsed.data.handle || (await freeHandle(person.name, person.id)), isPublic };
    try {
      await prisma.profile.upsert({
        where: { personId: person.id },
        create: { ...data, personId: person.id },
        update: data,
      });
    } catch (error) {
      if (isCode(error, "P2002"))
        return fail(CHECK, { handle: "Another student already uses this address. Enter a different one." });
      throw error;
    }
    revalidatePath("/", "layout");
    return { ok: true, handle: data.handle };
  });
}
