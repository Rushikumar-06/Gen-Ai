import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/markdown";
import { Page, PageIntro } from "@/components/ui";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = { title: "Privacy" };

export default async function PrivacyPage() {
  const { privacy } = await getSettings();
  if (!privacy) notFound();
  return (
    <Page>
      <PageIntro title="Privacy" />
      <div className="max-w-[46rem]">
        <Markdown>{privacy}</Markdown>
      </div>
    </Page>
  );
}
