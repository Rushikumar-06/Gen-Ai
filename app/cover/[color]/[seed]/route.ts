import { coverSvg } from "@/lib/cover-svg";

export async function GET(_: Request, { params }: RouteContext<"/cover/[color]/[seed]">) {
  const { color, seed } = await params;
  return new Response(coverSvg(color, seed.slice(0, 100)), {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
