import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Gate } from "@/components/gate";
import { getAdmin } from "@/lib/admin";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <Gate>
      <h1 data-enter="lines" className="title text-5xl">Admin sign in</h1>
      <LoginForm />
      <p className="mt-6 text-muted">Forgot your password? Ask an owner for a reset link.</p>
      <p className="mt-6">
        <Link className="link" href="/">
          Back to the site
        </Link>
      </p>
    </Gate>
  );
}
