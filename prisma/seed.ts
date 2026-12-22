import "./env.ts";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma.ts";

const input = z
  .object({
    ADMIN_EMAIL: z.string().trim().toLowerCase().pipe(z.email()),
    ADMIN_NAME: z.string().trim().min(1),
    ADMIN_PASSWORD: z
      .string()
      .min(12, "Use at least 12 characters")
      .refine((value) => Buffer.byteLength(value) <= 72, "Use at most 72 bytes"),
  })
  .safeParse(process.env);

if (!input.success) {
  console.error(
    `Set ADMIN_EMAIL, ADMIN_NAME and ADMIN_PASSWORD, then run this again.\n${z.prettifyError(input.error)}`,
  );
  process.exit(1);
}

const { ADMIN_EMAIL: email, ADMIN_NAME: name, ADMIN_PASSWORD } = input.data;
const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);

await prisma.person.upsert({
  where: { email },
  update: { name, passwordHash, role: "SUPER_ADMIN", suspendedAt: null, sessionVersion: { increment: 1 } },
  create: { email, name, passwordHash, role: "SUPER_ADMIN" },
});
await prisma.$disconnect();
console.log(`Saved Super Admin ${email}`);
