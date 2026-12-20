import type { Metadata } from "next";
import Link from "next/link";
import { createHash } from "node:crypto";
import { Gate } from "@/components/gate";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/queries";
import { JoinForm } from "./join-form";

export const metadata: Metadata = { title: "Set your password", robots: { index: false, follow: false } };

export default async function JoinPage({ params }: PageProps<"/admin/join/[token]">) {
  const { token } = await params;
  const [settings, link] = await Promise.all([
    getSettings(),
    prisma.adminLink.findUnique({ where: { tokenHash: createHash("sha256").update(token).digest("hex") } }),
  ]);
  const works = link && !link.usedAt && link.expiresAt > new Date();
  return (
    <Gate>
      {works ? (
        <>
          <h1 data-enter="lines" className="title text-5xl">{link.adminId ? "Set a new password" : `Join ${settings.name}`}</h1>
          <p className="mt-3 text-lg text-muted">
            {link.name}, you’ll sign in as <span className="font-semibold break-all text-ink">{link.email}</span>.
          </p>
          <JoinForm token={token} email={link.email} />
        </>
      ) : (
        <>
          <h1 data-enter="lines" className="title text-5xl">This link doesn’t work any more</h1>
          <p className="mt-3 text-lg text-muted">It expired or was already used. Ask an owner for a new one.</p>
          <p className="mt-6">
            <Link className="button" href="/admin/login">
              Go to sign in
            </Link>
          </p>
        </>
      )}
    </Gate>
  );
}
