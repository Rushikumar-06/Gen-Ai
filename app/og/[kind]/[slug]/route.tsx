import { ImageResponse } from "next/og";
import { projectColor } from "@/components/project";
import { colorOf } from "@/lib/content";
import { coverSvg } from "@/lib/cover-svg";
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
  const { ground } = colorOf(item.color);
  const art = `data:image/svg+xml;base64,${Buffer.from(coverSvg(item.color, slug)).toString("base64")}`;
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: "#ffffff", color: "#14171f" }}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: 690,
          padding: 64,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 32 }}>
          {settings.name}
          <div style={{ width: 14, height: 28, marginLeft: 6, background: ground }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "block",
              fontSize: item.title.length > 70 ? 50 : 64,
              lineHeight: 1.1,
              letterSpacing: -2,
              lineClamp: 5,
            }}
          >
            {item.title}
          </div>
          <div style={{ display: "block", marginTop: 28, fontSize: 28, color: "#596173", lineClamp: 1 }}>
            {item.detail}
          </div>
        </div>
      </div>
      <div style={{ display: "flex", width: 510, height: 630, overflow: "hidden", background: ground }}>
        <img src={art} alt="" width={945} height={630} style={{ marginLeft: -217 }} />
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
    },
  );
}
