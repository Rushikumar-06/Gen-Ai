import type { MetadataRoute } from "next";
import { PAGES } from "@/lib/content";
import { getSettings, listAddresses } from "@/lib/queries";
import { absolute } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [settings, found] = await Promise.all([getSettings(), listAddresses()]);
  const { articles, events, projects, updates, threads, students, branches } = found;
  const pages = ["/", ...Object.values(PAGES).map(({ href }) => href), "/about", "/sign-up"];
  if (settings.privacy) pages.push("/privacy");
  const entry = (path: string, lastModified?: Date) => ({ url: absolute(path), lastModified });
  return [
    ...pages.map((path) => entry(path)),
    ...branches.map(({ slug }) => entry(`/branches/${slug}`)),
    ...articles.map(({ slug, updatedAt }) => entry(`/blog/${slug}`, updatedAt)),
    ...events.map(({ slug, updatedAt }) => entry(`/events/${slug}`, updatedAt)),
    ...projects.map(({ slug, updatedAt }) => entry(`/projects/${slug}`, updatedAt)),
    ...updates.map(({ id, updatedAt }) => entry(`/updates/${id}`, updatedAt)),
    ...threads.map(({ id, lastPostAt }) => entry(`/discussions/${id}`, lastPostAt)),
    ...students.map(({ handle, updatedAt }) => entry(`/students/${handle}`, updatedAt)),
  ];
}
