import Image from "next/image";
import type { Member } from "@/generated/prisma/client";

const LINKS = [
  ["linkedinUrl", "LinkedIn"],
  ["githubUrl", "GitHub"],
  ["websiteUrl", "Website"],
] as const;

export function MemberCard({ member }: { member: Member }) {
  return (
    <li className="flex flex-col gap-2">
      {member.photoUrl && (
        <Image
          src={member.photoUrl}
          alt={member.name}
          width={480}
          height={480}
          className="aspect-square w-full rounded-md object-cover"
        />
      )}
      <h3 className="text-xl font-bold">{member.name}</h3>
      <p className="font-semibold">{member.role}</p>
      {member.bio && <p className="text-muted">{member.bio}</p>}
      <p className="flex flex-wrap gap-4 empty:hidden">
        {LINKS.map(([key, label]) => {
          const url = member[key];
          return (
            url && (
              <a key={key} className="link" href={url} target="_blank" rel="noopener noreferrer">
                {label}
                <span className="sr-only"> for {member.name}</span>
              </a>
            )
          );
        })}
      </p>
    </li>
  );
}
