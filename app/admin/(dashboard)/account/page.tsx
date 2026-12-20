import type { Metadata } from "next";
import { AdminTitle } from "@/components/admin-ui";
import { NameForm, PasswordForm } from "@/components/people";
import { requireAdmin } from "@/lib/admin";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const admin = await requireAdmin();
  return (
    <>
      <AdminTitle title="Account" note={admin.email} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="panel sm:p-8">
          <h2 className="heading mb-4 text-2xl">Your name</h2>
          <NameForm name={admin.name} />
        </section>
        <section className="panel sm:p-8">
          <h2 className="heading mb-4 text-2xl">Password</h2>
          <PasswordForm email={admin.email} />
        </section>
      </div>
    </>
  );
}
