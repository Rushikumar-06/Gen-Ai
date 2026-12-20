import { NextResponse, type NextFetchEvent, type NextProxy, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";

function secured(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const development = process.env.NODE_ENV === "development";
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' https: data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(request.nextUrl.protocol === "https:" ? ["upgrade-insecure-requests"] : []),
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

const admin = auth((request) => {
  const { pathname, origin } = request.nextUrl;
  const open = pathname === "/admin/login" || pathname.startsWith("/admin/join/");
  if (!request.auth && !open && !request.headers.has("next-action"))
    return Response.redirect(new URL("/admin/login", origin));
  return secured(request);
}) as unknown as NextProxy;

export function proxy(request: NextRequest, event: NextFetchEvent) {
  return /^\/admin(\/|$)/.test(request.nextUrl.pathname)
    ? admin(request, event)
    : secured(request);
}

export const config = {
  matcher: [
    {
      source: "/((?!api/|_next/static|_next/image|og/|photos/|ribbon|wave.svg|icon|apple-icon.png|manifest.webmanifest|sw.js|feed.xml|sitemap.xml|robots.txt).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
