import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getArticle, getBranch, getEvent, getProject, getSettings, getStudent, getUpdate } from "@/lib/queries";
import { formatDateTime } from "@/lib/rules";

const background = `data:image/jpeg;base64,${await readFile(join(process.cwd(), "assets/share.jpg"), "base64")}`;

async function find(kind: string, slug: string) {
  if (kind === "blog") {
    const item = await getArticle(slug);
    return item && { title: item.title, detail: `By ${item.author}` };
  }
  if (kind === "events") {
    const item = await getEvent(slug);
    return item && { title: item.title, detail: formatDateTime(item.startAt) };
  }
  if (kind === "projects") {
    const item = await getProject(slug);
    return item && { title: item.title, detail: `Built by ${item.builders}` };
  }
  if (kind === "updates") {
    const item = await getUpdate(slug);
    return item && { title: item.title, detail: item.deadline ? `Closes ${formatDateTime(item.deadline)}` : item.category.name };
  }
  if (kind === "students") {
    const item = await getStudent(slug);
    return item && { title: item.person.name, detail: item.headline ?? item.person.branch?.name ?? "" };
  }
  if (kind === "branches") {
    const item = await getBranch(slug);
    return item && { title: item.name, detail: (await getSettings()).college };
  }
  if (kind === "site" && slug === "home") return { title: (await getSettings()).headline, detail: "" };
  return null;
}

export async function GET(_: Request, { params }: RouteContext<"/og/[kind]/[slug]">) {
  const { kind, slug } = await params;
  const [item, settings] = await Promise.all([find(kind, slug), getSettings()]);
  if (!item) return new Response("Not found", { status: 404 });
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: 72,
        color: "#0b1533",
      }}
    >
      <img src={background} alt="" width={1200} height={630} style={{ position: "absolute", top: 0, left: 0 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 34 }}>
        <svg width="44" height="44" viewBox="4 4 25 25">
          <path
            d="M21.5 9.5A9.5 9.5 0 1 0 25.5 17H17"
            fill="none"
            stroke="#533afd"
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {settings.name}
      </div>
      <div style={{ display: "flex", flexDirection: "column", width: 800 }}>
        <div
          style={{
            display: "block",
            fontSize: item.title.length > 60 ? 58 : 76,
            lineHeight: 1.1,
            letterSpacing: -2.5,
            lineClamp: 4,
          }}
        >
          {item.title}
        </div>
        <div style={{ display: "block", marginTop: 28, fontSize: 32, color: "#59637f", lineClamp: 1 }}>{item.detail}</div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
    },
  );
}
