import type { MetadataRoute } from "next";
import { getSettings, listAddresses } from "@/lib/queries";
import { absolute } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [settings, { articles, events, projects }] = await Promise.all([getSettings(), listAddresses()]);
  const pages = ["/", "/blog", "/updates", "/events", "/projects", "/about", "/contact"];
  if (settings.privacy) pages.push("/privacy");
  const entries = (path: string, items: { slug: string; updatedAt: Date }[]) =>
    items.map(({ slug, updatedAt }) => ({ url: absolute(`${path}/${slug}`), lastModified: updatedAt }));
  return [
    ...pages.map((path) => ({ url: absolute(path) })),
    ...entries("/blog", articles),
    ...entries("/events", events),
    ...entries("/projects", projects),
  ];
}
