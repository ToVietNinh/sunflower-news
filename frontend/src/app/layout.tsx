import type { Metadata } from "next";
import { connection } from "next/server";
import { getSiteURL } from "@/lib/seo";
import { Suspense } from "react";
import { Epilogue, Merriweather, Red_Hat_Display } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { BookmarkProvider } from "@/components/providers/BookmarkProvider";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { PageLoading } from "@/components/shared/PageLoading";
import { GoogleAnalytics } from "@/components/shared/GoogleAnalytics";
import { GoogleAdSense } from "@/components/shared/GoogleAdSense";
import { getAdSensePublisherId } from "@/lib/ads";
import { fetchActiveAds, fetchNavigation, fetchAllCategories } from "@/lib/api";

const epilogue = Epilogue({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-epilogue",
  display: "swap",
});

const merriweather = Merriweather({
  subsets: ["latin"],
  weight: ["300", "400", "700"],
  style: ["normal", "italic"],
  variable: "--font-merriweather",
  display: "swap",
});

const redHatDisplay = Red_Hat_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-red-hat",
  display: "swap",
});

const siteMetadata: Metadata = {
  robots: { "max-image-preview": "large" },
  title: {
    default: "WonderBuzz365 — Independent Journalism, Culture & Innovation",
    template: "%s | WonderBuzz365",
  },
  description:
    "Where voices unite, stories flourish, and community thrives. Local news, education, practical innovation, food & travel, and visual dispatches.",
  openGraph: {
    type: "website",
    siteName: "WonderBuzz365",
    title: "WonderBuzz365 — Independent Journalism, Culture & Innovation",
    description:
      "Independent digital newspaper covering local reporting, education, innovation, food & travel, and documentary video dispatches.",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  return {
    ...siteMetadata,
    metadataBase: getSiteURL(),
    verification: { google: process.env.GOOGLE_SITE_VERIFICATION?.trim() || undefined },
  };
}

async function SiteContent({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [categories, navigation, ads] = await Promise.all([
    fetchAllCategories().catch(() => []),
    fetchNavigation().catch(() => ({ articles: [], trending: [] })),
    fetchActiveAds(),
  ]);

  const measurementId = process.env.GA_MEASUREMENT_ID?.trim();
  return (
    <AuthProvider>
      {measurementId && /^G-[A-Z0-9]+$/.test(measurementId) && (
        <GoogleAnalytics measurementId={measurementId} />
      )}
      <BookmarkProvider>
        <SiteChrome
          categories={categories}
          allArticles={navigation.articles}
          trending={navigation.trending}
          anchorAd={ads.find((ad) => ad.page === "Global" && ad.slotId === "global-sticky-bottom") ?? null}
        >
          {children}
        </SiteChrome>
      </BookmarkProvider>
    </AuthProvider>
  );
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();
  const publisherId = getAdSensePublisherId();
  return (
    <html
      lang="en"
      className={`${epilogue.variable} ${merriweather.variable} ${redHatDisplay.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-white text-black antialiased">
        {publisherId && <GoogleAdSense publisherId={publisherId} />}
        <Suspense fallback={<main className="flex-1"><PageLoading /></main>}>
          <SiteContent>{children}</SiteContent>
        </Suspense>
      </body>
    </html>
  );
}
