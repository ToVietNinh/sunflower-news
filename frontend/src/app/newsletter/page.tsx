import { pageMetadata } from "@/lib/seo";
import React from "react";
import type { Metadata } from "next";
import { Check, Mail } from "lucide-react";
import { NewsletterForm } from "@/components/shared/NewsletterForm";

export const metadata: Metadata = pageMetadata({
  title: "Newsletter",
  description: "Subscribe to the WonderBuzz365 newsletter for stories about everyday life, family and relationships, and for articles that share useful knowledge.",
  path: "/newsletter",
  noindex: false,
});

const BENEFITS = [
  "Stories about family, relationships and everyday life",
  "New stories and articles in one email",
  "Easy-to-read articles about animals, finance and technology",
  "You can ask us to stop the emails at any time",
];

export default function NewsletterPage() {
  return (
    <div>
      <section className="bg-[#fdf2f1] py-16 lg:py-24">
        <div className="container-editorial max-w-4xl">
          <div className="inline-flex items-center gap-2 bg-black px-3 py-1 font-ui text-xs font-bold uppercase tracking-widest text-[#e4a41e]">
            <Mail className="h-3.5 w-3.5" />
            <span>WonderBuzz365letter</span>
          </div>

          <h1 className="mt-5 font-display text-3xl font-black leading-[1.12] tracking-tight text-black sm:text-5xl">
            Join our community of <span className="text-[#504bdc]">SUBSCRIBERS</span> and stay
            ahead of what matters.
          </h1>

          <p className="mt-4 max-w-2xl font-serif text-base leading-[1.8] text-[#444444] sm:text-lg">
            Stories about everyday life, family and relationships, together with easy-to-read articles
            about animals, finance and technology.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {BENEFITS.map((b) => (
              <div key={b} className="flex items-start gap-2.5 border border-[#eedbd9] bg-white/80 p-4">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#504bdc]" />
                <span className="font-ui text-sm font-medium text-black">{b}</span>
              </div>
            ))}
          </div>

          <div className="mt-10 max-w-xl border border-[#eedbd9] bg-white p-6 shadow-sm sm:p-8">
            <NewsletterForm />
          </div>
        </div>
      </section>
    </div>
  );
}
