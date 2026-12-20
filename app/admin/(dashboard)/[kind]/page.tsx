import type { Metadata } from "next";
import Link from "next/link";
import { DeleteButton } from "@/components/delete-button";
import { Empty } from "@/components/ui";
import { listContent, parseKind } from "@/lib/admin";
import { KIND_LABELS } from "@/lib/content";
import { formatDate } from "@/lib/rules";

export async function generateMetadata({ params }: PageProps<"/admin/[kind]">): Promise<Metadata> {
  return { title: KIND_LABELS[parseKind((await params).kind)].many };
}

export default async function ContentListPage({ params }: PageProps<"/admin/[kind]">) {
  const kind = parseKind((await params).kind);
  const items = await listContent(kind);
  const { one, many } = KIND_LABELS[kind];

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-extrabold tracking-tight">{many}</h1>
        <Link href={`/admin/${kind}/new`} className="button">
          New {one}
        </Link>
      </div>
      {items.length === 0 && <Empty>No {many.toLowerCase()} yet. Create the first one.</Empty>}
      <ul>
        {items.map((item) => (
          <li
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-line py-4"
          >
            <div className="min-w-0">
              <h2 className="text-lg font-bold break-words">
                <Link href={`/admin/${kind}/${item.id}`} className="underline underline-offset-4 hover:bg-yellow">
                  {item.title}
                </Link>
              </h2>
              <p className="text-muted">
                <span
                  className={`mr-2 px-1.5 text-ink ${item.status === "PUBLISHED" ? "bg-mint" : "bg-yellow"}`}
                >
                  {item.status === "PUBLISHED" ? "Published" : "Draft"}
                </span>
                Edited {formatDate(item.updatedAt)}
              </p>
            </div>
            <div className="flex items-center gap-5">
              <a
                href={`/admin/preview/${kind}/${item.id}`}
                target="_blank"
                className="flex min-h-11 items-center font-semibold underline underline-offset-4"
              >
                Preview<span className="sr-only"> {item.title}</span>
              </a>
              <DeleteButton kind={kind} id={item.id} title={item.title} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
