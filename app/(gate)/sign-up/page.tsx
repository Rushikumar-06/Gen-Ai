import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Gate } from "@/components/gate";
import { one } from "@/components/ui";
import { localPath } from "@/lib/form";
import { getPerson } from "@/lib/person";
import { getSettings, listBranches } from "@/lib/queries";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = {
  title: "Join your branch",
  description: "Make an account with your email, pick your branch, and take part.",
};

export default async function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  const params = await searchParams;
  const next = localPath(one(params.next));
  const [person, settings, branches] = await Promise.all([getPerson(), getSettings(), listBranches()]);
  if (person) redirect("/account");
  const chosen = branches.find(({ slug }) => slug === one(params.branch));
  return (
    <Gate>
      <h1 className="title text-4xl sm:text-5xl">Join your branch</h1>
      <p className="mt-3 text-lg text-muted">
        Already have an account?{" "}
        <Link className="link" href={next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in"}>
          Sign in
        </Link>
      </p>
      {branches.length > 0 ? (
        <SignUpForm
          next={next}
          chosen={chosen?.id}
          branches={branches.map(({ id, name, college, color }) => ({ id, name, college, color }))}
          privacy={settings.privacy !== ""}
        />
      ) : (
        <>
          <p className="mt-6 text-lg">
            {settings.name} hasn’t added its branches yet, so nobody can sign up. You can read everything and register
            for events without an account.
          </p>
          <p className="mt-6 flex flex-wrap gap-3">
            <Link className="button" href="/events">
              See events
            </Link>
            <Link className="button-quiet" href="/contact">
              Contact the club
            </Link>
          </p>
        </>
      )}
    </Gate>
  );
}
