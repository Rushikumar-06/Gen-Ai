import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { prisma } from "./prisma";

const digest = (value: string) =>
  createHmac("sha256", process.env.AUTH_SECRET ?? "").update(value).digest("base64url").slice(0, 32);

export async function visitor() {
  const list = await headers();
  return list.get("x-forwarded-for")?.split(",")[0].trim() || list.get("x-real-ip") || "unknown";
}

export async function withinLimit(scope: string, subject: string, max: number, minutes: number) {
  const key = `${scope}:${digest(subject)}`;
  const [row] = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" AS r ("key", "count", "resetAt")
    VALUES (${key}, 1, (now() AT TIME ZONE 'utc') + make_interval(mins => ${minutes}::int))
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN r."resetAt" < (now() AT TIME ZONE 'utc') THEN 1 ELSE r."count" + 1 END,
      "resetAt" = CASE WHEN r."resetAt" < (now() AT TIME ZONE 'utc') THEN EXCLUDED."resetAt" ELSE r."resetAt" END
    RETURNING "count"`;
  if (Math.random() < 0.01) await prisma.rateLimit.deleteMany({ where: { resetAt: { lt: new Date() } } });
  return row.count <= max;
}
