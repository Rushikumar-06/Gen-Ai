import type { Metadata } from "next";
import Link from "next/link";
import { DetailsForm, PasswordForm } from "@/components/account-forms";
import { AdminTitle } from "@/components/admin-ui";
import { roleLabel } from "@/lib/access";
import { requireAdmin } from "@/lib/admin";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const admin = await requireAdmin();
  const place = admin.branch ? ` for ${admin.branch.name}, ${admin.branch.college}` : "";
  return (
    <>
      <AdminTitle title="Account" note={`${admin.email}. ${roleLabel(admin.role)}${place}.`}>
        <Link href="/account/profile" className="button-quiet">
          {admin.profile ? "Edit your public profile" : "Make a public profile"}
        </Link>
      </AdminTitle>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="panel sm:p-8">
          <h2 className="heading mb-4 text-2xl">Your name</h2>
          <DetailsForm name={admin.name} />
        </section>
        <section className="panel sm:p-8">
          <h2 className="heading mb-4 text-2xl">Password</h2>
          <PasswordForm email={admin.email} />
        </section>
      </div>
    </>
  );
}
