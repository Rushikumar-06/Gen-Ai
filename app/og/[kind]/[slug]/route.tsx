import { ImageResponse } from "next/og";
import { projectColor } from "@/components/project";
import { colorOf } from "@/lib/content";
import { getArticle, getEvent, getProject, getSettings } from "@/lib/queries";
import { formatDateTime } from "@/lib/rules";

async function find(kind: string, slug: string) {
  if (kind === "blog") {
    const item = await getArticle(slug);
    return item && { title: item.title, detail: `By ${item.author}`, color: item.category.color };
  }
  if (kind === "events") {
    const item = await getEvent(slug);
    return item && { title: item.title, detail: formatDateTime(item.startAt), color: item.category.color };
  }
  if (kind === "projects") {
    const item = await getProject(slug);
    return item && { title: item.title, detail: `Built by ${item.builders}`, color: projectColor(slug) };
  }
  return null;
}

export async function GET(_: Request, { params }: RouteContext<"/og/[kind]/[slug]">) {
  const { kind, slug } = await params;
  const [item, settings] = await Promise.all([find(kind, slug), getSettings()]);
  if (!item) return new Response("Not found", { status: 404 });
  const { ground, deep, on } = colorOf(item.color);
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: 72,
        background: `linear-gradient(135deg, ${ground}, ${deep})`,
        color: on,
      }}
    >
      <div style={{ display: "flex", fontSize: 34 }}>{settings.name}</div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            display: "block",
            fontSize: item.title.length > 70 ? 60 : 80,
            lineHeight: 1.08,
            letterSpacing: -2.5,
            lineClamp: 4,
          }}
        >
          {item.title}
        </div>
        <div style={{ display: "block", marginTop: 32, fontSize: 34, lineClamp: 1 }}>{item.detail}</div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
    },
  );
}
