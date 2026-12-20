import type { Metadata } from "next";
import { AdminTitle } from "@/components/admin-ui";
import { SettingsForm } from "@/components/settings-form";
import { requireOwner } from "@/lib/admin";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireOwner();
  return (
    <>
      <AdminTitle title="Settings" note="Saved changes show on the site straight away." />
      <SettingsForm defaults={await getSettings()} />
    </>
  );
}
