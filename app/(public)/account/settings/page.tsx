import type { Metadata } from "next";
import { AccountHead } from "@/components/account";
import { DeleteAccountForm, DetailsForm, PasswordForm } from "@/components/account-forms";
import { Page } from "@/components/ui";
import { isStaff } from "@/lib/access";
import { requirePerson } from "@/lib/person";
import { listBranches } from "@/lib/queries";

export const metadata: Metadata = { title: "Account settings" };

export default async function SettingsPage() {
  const person = await requirePerson("/account/settings");
  const staff = isStaff(person);
  const branches = staff
    ? undefined
    : (await listBranches()).map(({ id, name, college }) => ({ id, name, college }));
  const rows = [
    {
      title: "Your details",
      note: `You sign in as ${person.email}.${staff ? " A Super Admin can change your branch and role." : ""}`,
      content: <DetailsForm key={person.branchId} name={person.name} branchId={person.branchId} branches={branches} />,
    },
    {
      title: "Password",
      note: "Changing it signs you out everywhere else.",
      content: <PasswordForm email={person.email} />,
    },
    ...(staff
      ? []
      : [
          {
            title: "Delete your account",
            note: "This removes your profile, your event places and anything still waiting for review. Published articles stay without your name, and so do your discussion posts.",
            content: <DeleteAccountForm />,
          },
        ]),
  ];
  return (
    <Page>
      <AccountHead person={person} page="settings" />
      <div className="max-w-[60rem]">
        {rows.map(({ title, note, content }) => (
          <section key={title} className="grid gap-x-12 gap-y-5 border-t py-8 first:border-0 first:pt-0 md:grid-cols-2">
            <div>
              <h2 className="heading text-xl">{title}</h2>
              <p className="mt-1 max-w-sm break-words text-muted">{note}</p>
            </div>
            {content}
          </section>
        ))}
      </div>
    </Page>
  );
}
