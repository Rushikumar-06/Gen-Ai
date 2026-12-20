import type { Metadata } from "next";
import Link from "next/link";
import { ArticleView } from "@/components/article";
import { EventView } from "@/components/event";
import { SiteShell } from "@/components/site-shell";
import { UpdateItem } from "@/components/update";
import { getContent, parseKind } from "@/lib/admin";

export const metadata: Metadata = { title: "Preview", robots: { index: false } };

export default async function PreviewPage({ params }: PageProps<"/admin/preview/[kind]/[id]">) {
  const { kind, id } = await params;
  const content = await getContent(parseKind(kind), id);
  const now = new Date();

  return (
    <>
      <div className="bg-yellow">
        <p className="shell flex flex-wrap justify-between gap-x-6 gap-y-1 py-3 font-semibold">
          {content.item.status === "DRAFT"
            ? "Preview of a draft. Only admins can see this page."
            : "Preview. This is published."}
          <Link className="underline underline-offset-4" href={`/admin/${content.kind}/${id}`}>
            Back to editing
          </Link>
        </p>
      </div>
      <SiteShell>
        {content.kind === "articles" && <ArticleView article={content.item} />}
        {content.kind === "events" && <EventView event={content.item} now={now} />}
        {content.kind === "updates" && (
          <ul className="shell pt-12">
            <UpdateItem update={content.item} now={now} featured={content.item.isFeatured} />
          </ul>
        )}
      </SiteShell>
    </>
  );
}
