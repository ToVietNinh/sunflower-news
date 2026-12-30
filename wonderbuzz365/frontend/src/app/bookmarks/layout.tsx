import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Saved Stories",
  description: "Revisit the WonderBuzz365 stories you have saved to your reading list, from everyday life and family stories to articles about animals, finance and technology.",
  path: "/bookmarks",
  noindex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) { return children; }
