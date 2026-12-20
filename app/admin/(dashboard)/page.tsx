import Link from "next/link";
import { countContent } from "@/lib/admin";
import { KIND_LABELS, KINDS } from "@/lib/content";

export default async function DashboardPage() {
  const counts = await Promise.all(KINDS.map(countContent));
  return (
    <>
      <h1 className="text-4xl font-extrabold tracking-tight">Dashboard</h1>
      <ul className="mt-8">
        {KINDS.map((kind, i) => (
          <li
            key={kind}
            className="flex flex-wrap items-center justify-between gap-4 border-t border-line py-6"
          >
            <div>
              <h2 className="text-2xl font-bold">
                <Link href={`/admin/${kind}`} className="underline decoration-2 underline-offset-4 hover:bg-yellow">
                  {KIND_LABELS[kind].many}
                </Link>
              </h2>
              <p className="mt-1 text-muted">
                {counts[i].published} published, {counts[i].draft}{" "}
                {counts[i].draft === 1 ? "draft" : "drafts"}
              </p>
            </div>
            <Link href={`/admin/${kind}/new`} className="button">
              New {KIND_LABELS[kind].one}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
