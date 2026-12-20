import type { Metadata } from "next";
import { Literata, Schibsted_Grotesk } from "next/font/google";
import { getSettings } from "@/lib/queries";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"] });
const literata = Literata({
  variable: "--font-literata",
  subsets: ["latin"],
  style: ["normal", "italic"],
  preload: false,
});

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export async function generateMetadata(): Promise<Metadata> {
  const { name, description, shareImageUrl } = await getSettings();
  return {
    metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
    title: { default: name, template: `%s | ${name}` },
    description,
    openGraph: { siteName: name, type: "website", images: shareImageUrl ? [shareImageUrl] : undefined },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${schibsted.variable} ${literata.variable}`}>
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
