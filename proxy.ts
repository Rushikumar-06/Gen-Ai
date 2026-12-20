import { auth } from "@/lib/auth";

export const proxy = auth((request) => {
  const isAction = request.headers.has("next-action");
  if (!request.auth && !isAction && request.nextUrl.pathname !== "/admin/login") {
    return Response.redirect(new URL("/admin/login", request.nextUrl.origin));
  }
});

export const config = { matcher: ["/admin/:path*"] };
