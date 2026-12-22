import type { Member } from "@/generated/prisma/client";
import type { WithBranch } from "@/lib/queries";
import { Avatar } from "./avatar";
import { BranchName } from "./branch";

const LINKS = [
  ["linkedinUrl", "LinkedIn"],
  ["githubUrl", "GitHub"],
  ["websiteUrl", "Website"],
] as const;

export function MemberCard({ member }: { member: WithBranch<Member> }) {
  return (
    <li className="flex flex-col items-start gap-0.5">
      <span className="portrait mb-4">
        <Avatar name={member.name} src={member.photoUrl} color={member.branch?.color} size={96} />
      </span>
      <h3 className="heading text-xl">{member.name}</h3>
      <p className="text-muted">{member.role}</p>
      {member.branch && (
        <p className="text-[0.9375rem] text-muted">
          <BranchName branch={member.branch} link />
        </p>
      )}
      {member.bio && <p className="mt-2 text-[0.9375rem]">{member.bio}</p>}
      <p className="flex flex-wrap gap-x-4 empty:hidden">
        {LINKS.map(([key, label]) => {
          const url = member[key];
          return (
            url && (
              <a
                key={key}
                className="link inline-flex min-h-11 items-center"
                href={url}
                target="_blank"
                rel="noopener noreferrer"
              >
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
