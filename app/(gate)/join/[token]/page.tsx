import type { Metadata } from "next";
import Link from "next/link";
import { createHash } from "node:crypto";
import { Gate } from "@/components/gate";
import { roleLabel } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/queries";
import { JoinForm } from "./join-form";

export const metadata: Metadata = { title: "Set your password", robots: { index: false, follow: false } };

export default async function JoinPage({ params }: PageProps<"/join/[token]">) {
  const { token } = await params;
  const [settings, link] = await Promise.all([
    getSettings(),
    prisma.accessLink.findUnique({
      where: { tokenHash: createHash("sha256").update(token).digest("hex") },
      include: { branch: { select: { name: true, college: true } } },
    }),
  ]);
  const works = link && !link.usedAt && link.expiresAt > new Date();
  return (
    <Gate>
      {works ? (
        <>
          <h1 className="title text-4xl sm:text-5xl">
            {link.personId ? "Set a new password" : `Join ${settings.name}`}
          </h1>
          <p className="mt-3 text-lg text-muted">
            {link.name}, you’ll sign in as <span className="font-semibold wrap-anywhere text-ink">{link.email}</span>
            {!link.personId && ` and work as ${roleLabel(link.role)}${link.branch ? ` for ${link.branch.name}, ${link.branch.college}` : ""}`}
            .
          </p>
          <JoinForm token={token} email={link.email} />
        </>
      ) : (
        <>
          <h1 className="title text-4xl sm:text-5xl">This link doesn’t work any more</h1>
          <p className="mt-3 text-lg text-muted">
            It expired or was already used. Ask the person who sent it for a new one.
          </p>
          <p className="mt-6">
            <Link className="button" href="/sign-in">
              Go to sign in
            </Link>
          </p>
        </>
      )}
    </Gate>
  );
}
