import type { Metadata } from "next";
import { SettingsForm } from "@/components/settings-form";
import { requireOwner } from "@/lib/admin";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireOwner();
  return (
    <>
      <h1 className="mb-8 text-4xl font-extrabold tracking-tight">Settings</h1>
      <SettingsForm defaults={await getSettings()} />
    </>
  );
}
