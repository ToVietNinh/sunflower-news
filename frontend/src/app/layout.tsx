import type { Metadata } from "next";
import { Epilogue, Merriweather, Red_Hat_Display } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { BookmarkProvider } from "@/components/providers/BookmarkProvider";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { fetchActiveAds, fetchAllArticles, fetchAllCategories, fetchHomeData } from "@/lib/api";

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

export const metadata: Metadata = {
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

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [categories, allArticles, homeData, ads] = await Promise.all([
    fetchAllCategories().catch(() => []),
    fetchAllArticles().catch(() => []),
    fetchHomeData().catch(() => null),
    fetchActiveAds(),
  ]);

  return (
    <html
      lang="en"
      className={`${epilogue.variable} ${merriweather.variable} ${redHatDisplay.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-white text-black antialiased">
        <AuthProvider>
          <BookmarkProvider>
            <SiteChrome
              categories={categories}
              allArticles={allArticles}
              trending={homeData?.trending ?? []}
              anchorAd={ads.find((ad) => ad.page === "Global" && ad.slotId === "global-sticky-bottom") ?? null}
            >
              {children}
            </SiteChrome>
          </BookmarkProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
