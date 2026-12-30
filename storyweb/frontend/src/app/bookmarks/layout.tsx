import { SITE } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Saved Stories",
  description: `Revisit the stories you have saved to your ${SITE.name} reading list.`,
  path: "/bookmarks",
  noindex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) { return children; }
