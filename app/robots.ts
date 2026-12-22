import type { MetadataRoute } from "next";
import { absolute } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/account", "/admin", "/api/", "/discussions/new", "/join/", "/registration/", "/search", "/sign-in", "/submit/"],
    },
    sitemap: absolute("/sitemap.xml"),
  };
}
