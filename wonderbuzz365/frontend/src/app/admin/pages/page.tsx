"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ExternalLink, Save } from "lucide-react";
import { useAdminStore } from "@/components/admin/AdminStoreProvider";

export default function AdminPagesPage() {
  const { pages, saveStaticPage } = useAdminStore();
  const [selectedSlug, setSelectedSlug] = useState(pages[0]?.slug ?? "about-us");
  const current = pages.find((p) => p.slug === selectedSlug) ?? pages[0];

  const [title, setTitle] = useState(current?.title ?? "");
  const [subtitle, setSubtitle] = useState(current?.subtitle ?? "");
  const [contentHtml, setContentHtml] = useState(current?.content_html ?? "");

  const selectPage = (slug: string) => {
    const found = pages.find((p) => p.slug === slug);
    if (!found) return;
    setSelectedSlug(slug);
    setTitle(found.title);
    setSubtitle(found.subtitle);
    setContentHtml(found.content_html);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!current) return;
    saveStaticPage({
      slug: current.slug,
      title: title.trim() || current.title,
      subtitle: subtitle.trim(),
      content_html: contentHtml,
      updated_at: new Intl.DateTimeFormat("en-US", {
        month: "long",
        year: "numeric",
      }).format(new Date()),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-black text-black sm:text-3xl">Static Pages</h1>
        <p className="mt-1 font-ui text-sm text-[#666666]">
          Edit About Us, Contact Us, Privacy Policy, Cookie Policy, and Terms of Service.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="border border-[#e5e5e5] bg-white lg:col-span-3">
          <div className="border-b border-[#eaeaea] px-4 py-3 font-ui text-xs font-bold uppercase tracking-wider text-[#777777]">
            Pages ({pages.length})
          </div>
          <div className="divide-y divide-[#eaeaea]">
            {pages.map((p) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => selectPage(p.slug)}
                className={`flex w-full cursor-pointer flex-col px-4 py-3 text-left transition-colors ${
                  selectedSlug === p.slug
                    ? "bg-black text-white"
                    : "bg-white text-black hover:bg-[#fafafa]"
                }`}
              >
                <span className="font-display text-sm font-bold">{p.title}</span>
                <span
                  className={`mt-0.5 font-mono text-[11px] ${
                    selectedSlug === p.slug ? "text-[#e4a41e]" : "text-[#888888]"
                  }`}
                >
                  /p/{p.slug}
                </span>
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={handleSave}
          className="space-y-4 border border-[#e5e5e5] bg-white p-6 lg:col-span-9"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eaeaea] pb-4">
            <div>
              <h2 className="font-display text-lg font-black text-black">{current?.title}</h2>
              <p className="font-mono text-xs text-[#777777]">/p/{current?.slug}</p>
            </div>
            <div className="flex items-center gap-2.5">
              {current && (
                <Link
                  href={`/p/${current.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 border border-[#d8d8d8] px-3.5 py-2 font-ui text-xs font-bold uppercase tracking-wider text-black hover:border-black"
                >
                  <span>View Page</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
              <button
                type="submit"
                className="inline-flex cursor-pointer items-center gap-1.5 bg-[#504bdc] px-5 py-2 font-ui text-xs font-bold uppercase tracking-widest text-white hover:bg-black"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Changes</span>
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-black">
              Page Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-10 w-full border border-[#d8d8d8] px-3 font-display text-base font-bold outline-none focus:border-[#504bdc]"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-black">
              Subtitle
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="h-10 w-full border border-[#d8d8d8] px-3 font-ui text-sm outline-none focus:border-[#504bdc]"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-black">
              Content HTML
            </label>
            <textarea
              rows={14}
              value={contentHtml}
              onChange={(e) => setContentHtml(e.target.value)}
              className="w-full border border-[#d8d8d8] p-4 font-mono text-xs leading-relaxed outline-none focus:border-[#504bdc]"
            />
          </div>
        </form>
      </div>
    </div>
  );
}
