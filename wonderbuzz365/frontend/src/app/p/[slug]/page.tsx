import { pageMetadata } from "@/lib/seo";
import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { fetchStaticPage } from "@/lib/api";
import { ContactForm } from "@/components/shared/ContactForm";

export const dynamic = "force-dynamic";

interface StaticPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: StaticPageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await fetchStaticPage(slug);
  if (!page) notFound();
  return pageMetadata({
    title: page.title,
    description: page.subtitle + " " + page.content_html,
    path: `/p/${encodeURIComponent(page.slug)}`,
    image: undefined,
  });
}

export default async function StaticContentPage({ params }: StaticPageProps) {
  const { slug } = await params;
  const page = await fetchStaticPage(slug);
  if (!page) notFound();

  return (
    <div className="bg-white">
      <section className="border-b border-[#eaeaea] bg-[#fafafa] py-10 lg:py-14">
        <div className="container-editorial max-w-3xl">
          <nav className="mb-4 flex items-center gap-1.5 font-ui text-xs text-[#777777]">
            <Link href="/" className="hover:text-[#504bdc]">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-semibold text-black">{page.title}</span>
          </nav>
          <h1 className="font-display text-3xl font-black tracking-tight text-black sm:text-5xl">
            {page.title}
          </h1>
        </div>
      </section>

      <section className="py-10 lg:py-14">
        <div className="container-editorial max-w-3xl">
          <p className="mb-6 font-ui text-xs font-bold uppercase tracking-widest text-[#504bdc]">
            {page.title}
          </p>
          <div
            className="article-prose"
            dangerouslySetInnerHTML={{ __html: page.content_html }}
          />

          {page.slug === "contact-us" && (
            <div className="mt-12 border border-[#eaeaea] bg-[#fdf2f1] p-6 sm:p-10">
              <h2 className="font-display text-2xl font-black text-black">Send a Direct Message</h2>
              <div className="mt-6">
                <ContactForm />
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
