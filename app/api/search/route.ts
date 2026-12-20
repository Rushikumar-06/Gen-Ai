import { searchSite } from "@/lib/queries";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q") ?? "";
  return Response.json(await searchSite(query, 4), { headers: { "Cache-Control": "private, max-age=30" } });
}
