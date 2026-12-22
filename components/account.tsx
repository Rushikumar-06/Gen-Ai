import { logOut } from "@/app/(gate)/actions";
import { roleLabel } from "@/lib/access";
import { REVIEW_STATUSES } from "@/lib/content";
import type { Person } from "@/lib/person";
import { Badge } from "./admin-ui";
import { Avatar } from "./avatar";
import { BranchName } from "./branch";
import { Icon } from "./icon";
import { Tabs } from "./ui";

const PAGES = {
  overview: { href: "/account", label: "Overview" },
  profile: { href: "/account/profile", label: "Profile" },
  settings: { href: "/account/settings", label: "Settings" },
};

export function AccountHead({ person, page }: { person: Person; page: keyof typeof PAGES }) {
  return (
    <header className="head pb-3!">
      <div className="flex items-center gap-4">
        <Avatar name={person.name} color={person.branch?.color} size={60} />
        <div className="min-w-0">
          <h1 className="title text-[clamp(1.75rem,3vw,2.5rem)] break-words">{person.name}</h1>
          <p className="mt-0.5 text-muted">
            {person.branch ? <BranchName branch={person.branch} link /> : roleLabel(person.role)}
          </p>
        </div>
        <form action={logOut} className="ml-auto self-start">
          <button className="button-quiet px-3.5 sm:px-5">
            <Icon name="exit" className="size-5" />
            <span className="max-sm:sr-only">Sign out</span>
          </button>
        </form>
      </div>
      <div className="mt-5 -ml-3">
        <Tabs
          label="Your account"
          items={Object.entries(PAGES).map(([key, item]) => ({ ...item, active: key === page }))}
        />
      </div>
    </header>
  );
}

const TONES = { SUBMITTED: "quiet", CHANGES: "hot", REJECTED: "quiet", PUBLISHED: "good", DRAFT: "quiet" } as const;

export const ReviewBadge = ({ status }: { status: keyof typeof TONES }) => (
  <Badge tone={TONES[status]}>
    {status === "PUBLISHED" ? "Published" : status === "DRAFT" ? "Taken down" : REVIEW_STATUSES[status]}
  </Badge>
);
