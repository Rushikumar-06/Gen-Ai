import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 py-16">
      <h1 className="text-3xl font-extrabold tracking-tight">Admin sign in</h1>
      <LoginForm />
      <p className="mt-8">
        <Link className="link" href="/">
          Back to the site
        </Link>
      </p>
    </main>
  );
}
