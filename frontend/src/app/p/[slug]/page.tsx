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
  if (!page) return { title: "Page Not Found" };
  return {
    title: page.title,
    description: page.subtitle,
  };
}

export default async function StaticContentPage({ params }: StaticPageProps) {
  const { slug } = await params;
  const page = await fetchStaticPage(slug);
  if (!page) notFound();

  return (
    <div className="bg-white">
      <section className="border-b border-[#eaeaea] bg-[#fafafa] py-10 lg:py-14">
        <div className="container-editorial max-w-4xl">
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
          <p className="mt-3 font-serif text-base text-[#555555] sm:text-lg">{page.subtitle}</p>
          <p className="mt-3 font-ui text-xs uppercase tracking-wider text-[#888888]">
            Last updated: {page.updated_at}
          </p>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="container-editorial max-w-4xl">
          <div
            className="article-prose"
            dangerouslySetInnerHTML={{ __html: page.content_html }}
          />

          {page.slug === "contact-us" && (
            <div className="mt-12 border border-[#eaeaea] bg-[#fdf2f1] p-6 sm:p-10">
              <h2 className="font-display text-2xl font-black text-black">Send a Direct Message</h2>
              <p className="mt-1 font-ui text-sm text-[#555555]">
                Our newsroom typically responds within one business day.
              </p>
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
