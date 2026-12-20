import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-5 py-16">
      <h1 className="title text-4xl">Admin sign in</h1>
      <LoginForm />
      <p className="mt-6 text-muted">Forgot your password? Ask an owner for a reset link.</p>
      <p className="mt-6">
        <Link className="link" href="/">
          Back to the site
        </Link>
      </p>
    </main>
  );
}
