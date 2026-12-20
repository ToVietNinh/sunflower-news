import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Sign In",
  description: "Sign in to your WonderBuzz365 account to save stories, revisit your reading list and follow independent reporting on news, culture, education and innovation.",
  path: "/login",
  noindex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) { return children; }
