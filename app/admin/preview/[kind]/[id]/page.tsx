import type { Metadata } from "next";
import Link from "next/link";
import { ArticleView } from "@/components/article";
import { EventView } from "@/components/event";
import { MemberCard } from "@/components/member";
import { ProjectView } from "@/components/project";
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
      <div className="bg-hot-soft text-hot">
        <p className="mx-auto flex max-w-[88rem] flex-wrap justify-between gap-x-6 gap-y-1 px-5 py-3 font-semibold md:px-8">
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
        {content.kind === "projects" && <ProjectView project={content.item} />}
        {content.kind === "members" && (
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3">
            <MemberCard member={content.item} />
          </ul>
        )}
        {content.kind === "updates" && (
          <ul className="max-w-5xl">
            <UpdateItem update={content.item} now={now} featured={content.item.isFeatured} />
          </ul>
        )}
      </SiteShell>
    </>
  );
}
