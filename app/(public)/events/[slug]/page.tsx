import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventView } from "@/components/event";
import { getEvent } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/events/[slug]">): Promise<Metadata> {
  const event = await getEvent((await params).slug);
  if (!event) return { title: "Page not found" };
  const { title, posterUrl } = event;
  const description = event.description.slice(0, 160);
  return {
    title,
    description,
    openGraph: { title, description, images: posterUrl ? [posterUrl] : undefined },
  };
}

export default async function EventPage({ params }: PageProps<"/events/[slug]">) {
  const event = await getEvent((await params).slug);
  if (!event) notFound();
  return <EventView event={event} now={new Date()} />;
}
