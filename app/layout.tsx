import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import { CookieBanner } from "@/components/legal/CookieBanner";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-fraunces",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

// Base URL used for resolving relative image paths in OpenGraph / Twitter
// metadata. `metadataBase` is required for the social platforms to fetch
// the auto-generated OG image; otherwise Next.js logs a warning and shares
// fall back to a broken preview.
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://maponim.com";

const SOCIAL_TITLE =
  "Maponim · Turn your Google reviews into a website your customers love";
const SOCIAL_DESCRIPTION =
  "Beautiful, mobile, ready in minutes — no design or code. Paste your Google Maps link and we'll do the rest.";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: "Maponim · Turn reviews into a website your customers love",
  description:
    "Generate a high-converting one-page website for your business from your Google reviews.",
  openGraph: {
    type: "website",
    siteName: "Maponim",
    title: SOCIAL_TITLE,
    description: SOCIAL_DESCRIPTION,
    url: APP_URL,
    locale: "en_US",
    // The image itself comes from app/opengraph-image.tsx, which Next.js
    // auto-discovers and injects into og:image at the right resolution.
  },
  twitter: {
    card: "summary_large_image",
    title: SOCIAL_TITLE,
    description: SOCIAL_DESCRIPTION,
    // twitter:image is similarly populated from app/opengraph-image.tsx.
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`scroll-smooth ${fraunces.variable} ${inter.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Mark JS-capable before first paint so scroll-reveal hidden states
            only apply with JS present. No-JS users see all content. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "document.documentElement.classList.add('js')",
          }}
        />
      </head>
      <body>
        {children}
        <CookieBanner />
        {/* Vercel Web Analytics + Speed Insights. Both are cookieless and
            collect only aggregate, anonymous data (page views, referrers,
            countries; Core Web Vitals). Disclosed in the Privacy Policy
            and Cookies Policy as sub-processors. */}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
