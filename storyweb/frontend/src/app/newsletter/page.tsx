import { SITE } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";
import React from "react";
import type { Metadata } from "next";
import { Check, Mail } from "lucide-react";
import { NewsletterForm } from "@/components/shared/NewsletterForm";

export const metadata: Metadata = pageMetadata({
  title: "Newsletter",
  description: `Subscribe to the ${SITE.name} newsletter and hear about new stories.`,
  path: "/newsletter",
  noindex: false,
});

const BENEFITS = [
  "Short fiction about family, love and second chances",
  "New stories in one email",
  "Stories in several languages",
  "You can ask us to stop the emails at any time",
];

export default function NewsletterPage() {
  return (
    <div>
      <section className="bg-blush py-16 lg:py-24">
        <div className="container-editorial max-w-4xl">
          <div className="inline-flex items-center gap-2 bg-night px-3 py-1 font-ui text-xs font-bold uppercase tracking-widest text-gold">
            <Mail className="h-3.5 w-3.5" />
            <span>Newsletter</span>
          </div>

          <h1 className="mt-5 font-display text-3xl font-black leading-[1.12] tracking-tight text-black sm:text-5xl">
            Hear about <span className="text-brand">new stories</span> first.
          </h1>

          <p className="mt-4 max-w-2xl font-serif text-base leading-[1.8] text-[#444444] sm:text-lg">
            {SITE.tagline}
          </p>

          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {BENEFITS.map((b) => (
              <div key={b} className="flex items-start gap-2.5 border border-brand/15 bg-white/80 p-4">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <span className="font-ui text-sm font-medium text-black">{b}</span>
              </div>
            ))}
          </div>

          <div className="mt-10 max-w-xl border border-brand/15 bg-white p-6 shadow-sm sm:p-8">
            <NewsletterForm />
          </div>
        </div>
      </section>
    </div>
  );
}
