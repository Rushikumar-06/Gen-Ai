import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Gate } from "@/components/gate";
import { one } from "@/components/ui";
import { isStaff } from "@/lib/access";
import { localPath } from "@/lib/form";
import { getPerson } from "@/lib/person";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const next = localPath(one((await searchParams).next));
  const person = await getPerson();
  if (person) redirect(isStaff(person) ? "/admin" : "/account");
  return (
    <Gate>
      <h1 className="title text-4xl sm:text-5xl">Sign in</h1>
      <p className="mt-3 text-lg text-muted">
        New here?{" "}
        <Link className="link" href={next ? `/sign-up?next=${encodeURIComponent(next)}` : "/sign-up"}>
          Join your branch
        </Link>
      </p>
      <SignInForm next={next} />
      <p className="mt-6 text-muted">
        Forgot your password?{" "}
        <Link className="link" href="/contact">
          Ask the club for a reset link
        </Link>
      </p>
    </Gate>
  );
}
