import { getSettings, latestForReaders } from "@/lib/queries";
import { absolute } from "@/lib/site";

export const dynamic = "force-dynamic";

const xml = (text: string) =>
  text
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export async function GET() {
  const [settings, articles] = await Promise.all([getSettings(), latestForReaders()]);
  const items = articles
    .map((article) => {
      const url = xml(absolute(`/blog/${article.slug}`));
      return `<item><title>${xml(article.title)}</title><link>${url}</link><guid>${url}</guid><description>${xml(article.description)}</description><dc:creator>${xml(article.author)}</dc:creator><category>${xml(article.category.name)}</category>${article.publishedAt ? `<pubDate>${article.publishedAt.toUTCString()}</pubDate>` : ""}</item>`;
    })
    .join("");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${xml(settings.name)}</title><link>${xml(absolute("/"))}</link><atom:link href="${xml(absolute("/feed.xml"))}" rel="self" type="application/rss+xml"/><description>${xml(settings.description)}</description><language>en</language>${items}</channel></rss>`,
    { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } },
  );
}
