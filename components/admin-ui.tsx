import { Path } from "./ui";

export function AdminTitle({
  title,
  note,
  back,
  mesh = false,
  children,
}: {
  title: string;
  note?: string;
  back?: { href: string; label: string };
  mesh?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <header className="head flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      {mesh && <span aria-hidden className="mesh" />}
      <div className="min-w-0">
        {back && <Path {...back} />}
        <h1 className="title text-[clamp(1.875rem,3.2vw,2.5rem)] break-words">{title}</h1>
        {note && <p className="mt-1.5 text-muted">{note}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </header>
  );
}

const TONES = {
  good: "bg-good-soft text-good",
  hot: "bg-hot-soft text-hot",
  quiet: "bg-sunken text-muted",
};

export function Badge({ tone, children }: { tone: keyof typeof TONES; children: React.ReactNode }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[0.9375rem] font-semibold ${TONES[tone]}`}>{children}</span>
  );
}

export const StatusBadge = ({ status }: { status: "DRAFT" | "PUBLISHED" }) =>
  status === "PUBLISHED" ? <Badge tone="good">Published</Badge> : <Badge tone="hot">Draft</Badge>;
