import type { Metadata, Viewport } from "next";
import { Cairo, Inter } from "next/font/google";
import { AnalyticsLoader } from "@/components/AnalyticsLoader";
import { LanguageProvider } from "@/components/LanguageProvider";
import { SiteProtection } from "@/components/SiteProtection";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  variable: "--font-cairo",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#46676C",
  width: "device-width",
  initialScale: 1,
};

const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || "";
let siteUrl = "https://abdullah-portfolio-clean.vercel.app";
try {
  if (rawSiteUrl) {
    siteUrl = new URL(rawSiteUrl).origin;
  }
} catch {
  siteUrl = "https://abdullah-portfolio-clean.vercel.app";
}
const googleVerification =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim() || undefined;
const bingVerification =
  process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION?.trim() || undefined;
const verification: Metadata["verification"] | undefined =
  googleVerification || bingVerification
    ? {
        ...(googleVerification ? { google: googleVerification } : {}),
        ...(bingVerification
          ? { other: { "msvalidate.01": bingVerification } }
          : {}),
      }
    : undefined;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "عبدالله مبرمج باك اند | Backend & Full-Stack Developer",
    template: "%s | عبدالله مبرمج باك اند",
  },
  description:
    "عبدالله مبرمج باك اند (عبدالله المبرمج) — مطور Backend و Full-Stack متخصص في JavaScript و TypeScript و Node.js و React و Next.js و HTML5 و CSS3 و MongoDB و PostgreSQL.",
  keywords: [
    "عبدالله مبرمج باك اند",
    "عبدالله المبرمج",
    "مبرمج باك اند",
    "عبدالله",
    "مبرمج",
    "مطور باك اند",
    "مطور فول ستاك",
    "مطور مواقع الإسكندرية",
    "Abdullah Developer",
    "Abdullah Kamel",
    "Backend Developer",
    "Full-Stack Developer",
    "JavaScript",
    "TypeScript",
    "Node.js",
    "React",
    "Next.js",
    "HTML5",
    "CSS3",
    "Tailwind CSS",
    "MongoDB",
    "PostgreSQL",
    "Alexandria University",
  ],
  authors: [{ name: "عبدالله المبرمج" }],
  creator: "عبدالله المبرمج",
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [{ url: "/icon.png", type: "image/png" }],
    apple: [{ url: "/apple-icon.png", type: "image/png" }],
    shortcut: ["/icon.png"],
  },
  openGraph: {
    type: "website",
    locale: "ar_EG",
    alternateLocale: ["en_US"],
    url: siteUrl,
    siteName: "عبدالله مبرمج باك اند",
    title: "عبدالله مبرمج باك اند | Backend & Full-Stack Developer",
    description:
      "الموقع الشخصي والسيرة الذاتية التفاعلية لـ عبدالله المبرمج — JavaScript • TypeScript • Node.js • React • Next.js • Full-Stack Apps.",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "Abdullah — Frosted Glass Mask Brand Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "عبدالله المبرمج | Backend & Full-Stack Developer",
    description:
      "Backend & Full-Stack Developer (JS, TS, Node.js, React, Next.js, HTML5, CSS3, PostgreSQL, MongoDB) — Alexandria University.",
    images: ["/opengraph-image.png"],
  },
  ...(verification ? { verification } : {}),
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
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
      dir="ltr"
      className={`${inter.variable} ${cairo.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased selection:bg-sand-300 selection:text-charcoal-900">
        <SiteProtection />
        <LanguageProvider defaultLocale="en">{children}</LanguageProvider>
        <AnalyticsLoader />
      </body>
    </html>
  );
}
