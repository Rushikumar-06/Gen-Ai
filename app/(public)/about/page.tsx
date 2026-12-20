import type { Metadata } from "next";
import Link from "next/link";
import { Markdown } from "@/components/markdown";
import { MemberCard } from "@/components/member";
import { Page, PageIntro } from "@/components/ui";
import { getSettings, listMembers } from "@/lib/queries";

export const metadata: Metadata = { title: "About" };

export default async function AboutPage() {
  const [settings, members] = await Promise.all([getSettings(), listMembers()]);
  return (
    <Page>
      <PageIntro
        title={`About ${settings.name}`}
        tools={
          <Link href="/contact" className="button">
            Contact us
          </Link>
        }
      >
        {settings.intro}
      </PageIntro>
      {settings.about && (
        <div className="max-w-[46rem] pb-14">
          <Markdown>{settings.about}</Markdown>
        </div>
      )}
      {members.length > 0 && (
        <section className={settings.about ? "section" : ""}>
          <h2 className="title mb-9 text-[clamp(1.75rem,3vw,2.5rem)]">Team</h2>
          <ul className="rise grid gap-x-10 gap-y-12 min-[28rem]:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))]">
            {members.map((member) => (
              <MemberCard key={member.id} member={member} />
            ))}
          </ul>
        </section>
      )}
    </Page>
  );
}
