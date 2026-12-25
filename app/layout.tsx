import type { Metadata } from "next";
import { headers } from "next/headers";
import { Bricolage_Grotesque, Onest } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { Track } from "@/components/track";
import { LOOK_SCRIPT } from "@/lib/look";
import "./globals.css";

const onest = Onest({ variable: "--font-onest", subsets: ["latin", "latin-ext"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin", "latin-ext"] });

/** The address comes from the request, so the share banner works on any domain without a setting. */
export async function generateMetadata(): Promise<Metadata> {
  const h = await headers();
  return {
    metadataBase: URL.parse(`${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`),
    title: "Stream Linkos",
    description: "Odkazy z Kick chatu na jednom místě.",
    openGraph: { siteName: "Stream Linkos", type: "website", locale: "cs_CZ" },
    twitter: { card: "summary_large_image" },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="cs" suppressHydrationWarning className={`${onest.variable} ${bricolage.variable} dark h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LOOK_SCRIPT }} />
      </head>
      <body className="relative isolate flex min-h-full flex-col">
        <SiteNav />
        {children}
        <SiteFooter />
        <Track />
      </body>
    </html>
  );
}
