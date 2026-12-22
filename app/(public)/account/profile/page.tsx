import type { Metadata } from "next";
import { AccountHead } from "@/components/account";
import { ProfileForm } from "@/components/profile-form";
import { Page } from "@/components/ui";
import type { Entry } from "@/lib/content";
import { requirePerson } from "@/lib/person";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Your profile" };

export default async function ProfilePage() {
  const person = await requirePerson("/account/profile");
  const profile = await prisma.profile.findUnique({ where: { personId: person.id } });
  return (
    <Page>
      <AccountHead person={person} page="profile" />
      <ProfileForm
        isPublic={profile?.isPublic ?? false}
        defaults={{
          handle: profile?.handle ?? "",
          headline: profile?.headline ?? "",
          bio: profile?.bio ?? "",
          skills: profile?.skills.join(", ") ?? "",
          githubUrl: profile?.githubUrl ?? "",
          linkedinUrl: profile?.linkedinUrl ?? "",
          websiteUrl: profile?.websiteUrl ?? "",
          entries: (profile?.entries ?? []) as Entry[],
        }}
      />
    </Page>
  );
}
