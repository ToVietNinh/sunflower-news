import { SITE } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Sign In",
  description: `Sign in to your ${SITE.name} account to save stories and revisit your reading list.`,
  path: "/login",
  noindex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) { return children; }
