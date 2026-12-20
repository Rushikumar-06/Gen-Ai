import type { Metadata } from "next";
import Link from "next/link";
import { Markdown } from "@/components/markdown";
import { MemberCard } from "@/components/member";
import { Page } from "@/components/ui";
import { getSettings, listMembers } from "@/lib/queries";

export const metadata: Metadata = { title: "About" };

export default async function AboutPage() {
  const [settings, members] = await Promise.all([getSettings(), listMembers()]);
  return (
    <Page>
      <header className="mb-10 max-w-3xl">
        <h1 className="title text-[clamp(2.25rem,5vw,3.5rem)]">About {settings.name}</h1>
        <p className="mt-4 text-xl text-muted">{settings.intro}</p>
        <p className="mt-6">
          <Link href="/contact" className="button">
            Contact us
          </Link>
        </p>
      </header>
      {settings.about && (
        <div className="max-w-[44rem]">
          <Markdown>{settings.about}</Markdown>
        </div>
      )}
      {members.length > 0 && (
        <section className="mt-16">
          <h2 className="title mb-8 text-3xl">Team</h2>
          <ul className="grid gap-x-8 gap-y-11 min-[28rem]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {members.map((member) => (
              <MemberCard key={member.id} member={member} />
            ))}
          </ul>
        </section>
      )}
    </Page>
  );
}
