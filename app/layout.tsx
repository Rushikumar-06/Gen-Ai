import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import { headers } from "next/headers";
import { LoadingBar } from "@/components/loading-bar";
import { getSettings } from "@/lib/queries";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const mona = Mona_Sans({ variable: "--font-mona", subsets: ["latin"] });

const SAVED = `try{var d=document.documentElement.dataset,t=localStorage.getItem("theme");if(t==="light"||t==="dark")d.theme=t;if(localStorage.getItem("menu")==="small")d.menu="small"}catch(e){}`;

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0e20" },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const { name, description, shareImageUrl } = await getSettings();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: name, template: `%s | ${name}` },
    description,
    openGraph: { siteName: name, type: "website", images: [shareImageUrl || "/og/site/home"] },
    twitter: { card: "summary_large_image" },
    alternates: { types: { "application/rss+xml": "/feed.xml" } },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en" className={mona.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: SAVED }} />
      </head>
      <body>
        {children}
        <LoadingBar />
      </body>
    </html>
  );
}
