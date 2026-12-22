import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Talk } from "@/components/discussion";
import { Share } from "@/components/share";
import { Page } from "@/components/ui";
import { UpdateView } from "@/components/update";
import { listThreads } from "@/lib/discussions";
import { getUpdate } from "@/lib/queries";
import { absolute } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/updates/[id]">): Promise<Metadata> {
  const update = await getUpdate((await params).id);
  if (!update) return { title: "Page not found" };
  const { id, title } = update;
  const description = update.description.slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/updates/${id}` },
    openGraph: { title, description, images: [`/og/updates/${id}`] },
  };
}

export default async function UpdatePage({ params }: PageProps<"/updates/[id]">) {
  const update = await getUpdate((await params).id);
  if (!update) notFound();
  const now = new Date();
  const threads = await listThreads({ about: "update", id: update.id, page: 1, take: 4 });
  return (
    <Page key={update.id}>
      <UpdateView update={update} now={now}>
        <Share url={absolute(`/updates/${update.id}`)} title={update.title} />
        <Talk
          about={`update:${update.id}`}
          threads={threads.items}
          total={threads.total}
          now={now}
          className="max-w-[46rem]"
        />
      </UpdateView>
    </Page>
  );
}
