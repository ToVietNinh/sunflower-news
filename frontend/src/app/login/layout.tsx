import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Sign In",
  description: "Sign in to your WonderBuzz365 account to save stories about everyday life, revisit your reading list and find articles that share useful knowledge.",
  path: "/login",
  noindex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) { return children; }
