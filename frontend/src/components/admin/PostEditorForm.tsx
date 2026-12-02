"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bold,
  Eye,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  Loader2,
  Quote,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import type { ArticleFormat } from "@/types/news";
import {
  useAdminStore,
  type AdminPost,
  type PostStatus,
} from "@/components/admin/AdminStoreProvider";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 90);
}

function estimateReadingMinutes(html: string): number {
  const words = html
    .replace(/<[^>]+>/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

interface PostEditorFormProps {
  initialPost?: AdminPost;
}

export function PostEditorForm({ initialPost }: PostEditorFormProps) {
  const router = useRouter();
  const { categories, users, savePost, deletePost, uploadMedia } = useAdminStore();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [title, setTitle] = useState(initialPost?.title ?? "");
  const [slug, setSlug] = useState(initialPost?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initialPost));
  const [excerpt, setExcerpt] = useState(initialPost?.excerpt ?? "");
  const [contentHtml, setContentHtml] = useState(
    initialPost?.content_html ??
      "<p>Start writing your lead paragraph here...</p>\n<h2>Key Takeaway</h2>\n<p>Add supporting details, quotes, and field observations.</p>"
  );
  const [status, setStatus] = useState<PostStatus>(initialPost?.status ?? "draft");
  const [categoryId, setCategoryId] = useState<number>(
    initialPost?.category.id ?? categories[0]?.id ?? 1
  );
  const [authorId, setAuthorId] = useState<number>(
    initialPost?.author.id ?? users[0]?.id ?? 1
  );
  const [format, setFormat] = useState<ArticleFormat>(initialPost?.format ?? "article");
  const [videoDuration, setVideoDuration] = useState(initialPost?.video_duration ?? "");
  const [videoUrl, setVideoUrl] = useState(initialPost?.video_url ?? "");
  const [featuredImage, setFeaturedImage] = useState(
    initialPost?.featured_image ??
      "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1200&q=80"
  );
  const [imageCaption, setImageCaption] = useState(initialPost?.image_caption ?? "");
  const [tagsInput, setTagsInput] = useState(
    initialPost?.tags.map((t) => t.name).join(", ") ?? "Community, Local"
  );
  const [isFeatured, setIsFeatured] = useState(initialPost?.is_featured ?? false);
  const [isRecommended, setIsRecommended] = useState(initialPost?.is_recommended ?? false);
  const [publishedAt, setPublishedAt] = useState(() => {
    const iso = initialPost?.published_at ?? new Date().toISOString();
    return iso.slice(0, 16);
  });
  const [editorMode, setEditorMode] = useState<"write" | "preview">("write");
  const [error, setError] = useState("");

  const readingTime = useMemo(() => estimateReadingMinutes(contentHtml), [contentHtml]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
  };

  const insertSnippet = (before: string, after = "", placeholder = "text") => {
    const el = textareaRef.current;
    if (!el) {
      setContentHtml((prev) => `${prev}\n${before}${placeholder}${after}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = contentHtml.slice(start, end) || placeholder;
    const next =
      contentHtml.slice(0, start) + before + selected + after + contentHtml.slice(end);
    setContentHtml(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + before.length + selected.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!title.trim()) {
      setError("Headline is required.");
      return;
    }
    const finalSlug = slug.trim() || slugify(title);
    const chosenCat = categories.find((c) => c.id === categoryId) ?? categories[0];
    const chosenAuthor = users.find((u) => u.id === authorId) ?? users[0];
    const parsedTags = tagsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name, idx) => ({ id: idx + 1, name, slug: slugify(name) }));

    setSaving(true);
    const saved = await savePost({
      id: initialPost?.id,
      title: title.trim(),
      slug: finalSlug,
      excerpt: excerpt.trim() || title.trim(),
      content_html: contentHtml,
      featured_image: featuredImage.trim(),
      image_caption: imageCaption.trim(),
      format,
      video_duration: format === "video" ? videoDuration.trim() || "05:00" : undefined,
      video_url: format === "video" ? videoUrl.trim() : undefined,
      is_featured: isFeatured,
      is_recommended: isRecommended,
      is_exclusive: false,
      view_count: initialPost?.view_count ?? 0,
      reading_time_min: readingTime,
      published_at: new Date(publishedAt).toISOString(),
      author: chosenAuthor,
      category: chosenCat,
      tags: parsedTags,
      status,
    });
    setSaving(false);

    if (saved) {
      router.push("/admin/posts");
    }
  };

  const handleDelete = async () => {
    if (!initialPost) return;
    if (window.confirm(`Delete “${initialPost.title}”? This cannot be undone.`)) {
      await deletePost(initialPost.id);
      router.push("/admin/posts");
    }
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const uploadedUrl = await uploadMedia(file);
    if (uploadedUrl) {
      setFeaturedImage(uploadedUrl);
    }
    setUploading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e2e2e2] pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/posts"
            className="flex h-9 w-9 items-center justify-center border border-[#d8d8d8] bg-white text-black hover:border-black"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="font-display text-2xl font-black text-black">
              {initialPost ? "Edit Article" : "New Article"}
            </h1>
            <p className="font-ui text-xs text-[#777777]">
              Estimated reading time: <strong>{readingTime} min</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {initialPost && (
            <>
              <Link
                href={`/${initialPost.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 border border-[#d8d8d8] bg-white px-4 py-2.5 font-ui text-xs font-bold uppercase tracking-wider text-black hover:border-black"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>View</span>
              </Link>
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex cursor-pointer items-center gap-1.5 border border-red-200 bg-white px-4 py-2.5 font-ui text-xs font-bold uppercase tracking-wider text-red-600 hover:bg-red-600 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            </>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex cursor-pointer items-center gap-2 bg-[#504bdc] px-6 py-2.5 font-ui text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-black disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>{saving ? "Saving..." : status === "published" ? "Publish / Save" : "Save Article"}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="border border-red-300 bg-red-50 px-4 py-3 font-ui text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      {/* Main 8-4 Editor Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 8 Cols: Title, Slug, Excerpt, Rich Body */}
        <div className="space-y-5 lg:col-span-8">
          <div className="border border-[#e5e5e5] bg-white p-6 space-y-4">
            <div>
              <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-black">
                Headline *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Write a compelling newspaper headline..."
                className="w-full border border-[#d8d8d8] px-4 py-3 font-display text-xl font-bold text-black outline-none focus:border-[#504bdc]"
              />
            </div>

            <div>
              <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-[#666666]">
                URL Slug
              </label>
              <div className="flex items-center border border-[#d8d8d8] bg-[#fafafa] focus-within:border-[#504bdc]">
                <span className="px-3 font-mono text-xs text-[#888888]">
                  sunflowernews.com/
                </span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                  }}
                  placeholder="article-url-slug"
                  className="h-10 flex-1 bg-white px-3 font-mono text-xs text-black outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-black">
                Excerpt / Summary (Sapo)
              </label>
              <textarea
                rows={3}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Concise 1-2 sentence summary shown on the homepage and social cards..."
                className="w-full border border-[#d8d8d8] p-3.5 font-serif text-sm text-black outline-none focus:border-[#504bdc]"
              />
            </div>
          </div>

          {/* Rich Content Editor + Live Preview */}
          <div className="border border-[#e5e5e5] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eaeaea] bg-[#fafafa] px-4 py-2.5">
              {/* Formatting Toolbar */}
              <div className="flex flex-wrap items-center gap-1">
                <ToolbarBtn
                  label="Bold"
                  onClick={() => insertSnippet("<strong>", "</strong>", "bold text")}
                >
                  <Bold className="h-4 w-4" />
                </ToolbarBtn>
                <ToolbarBtn
                  label="Italic"
                  onClick={() => insertSnippet("<em>", "</em>", "italic text")}
                >
                  <Italic className="h-4 w-4" />
                </ToolbarBtn>
                <ToolbarBtn
                  label="Heading 2"
                  onClick={() => insertSnippet("\n<h2>", "</h2>\n", "Section Subheading")}
                >
                  <Heading2 className="h-4 w-4" />
                </ToolbarBtn>
                <ToolbarBtn
                  label="Heading 3"
                  onClick={() => insertSnippet("\n<h3>", "</h3>\n", "Subsection")}
                >
                  <Heading3 className="h-4 w-4" />
                </ToolbarBtn>
                <ToolbarBtn
                  label="Pull Quote"
                  onClick={() =>
                    insertSnippet(
                      "\n<blockquote><p>&ldquo;",
                      "&rdquo;</p></blockquote>\n",
                      "Notable quote from an interview..."
                    )
                  }
                >
                  <Quote className="h-4 w-4" />
                </ToolbarBtn>
                <ToolbarBtn
                  label="Bullet List"
                  onClick={() =>
                    insertSnippet(
                      "\n<ul>\n  <li>",
                      "</li>\n  <li>Second takeaway</li>\n</ul>\n",
                      "First key point"
                    )
                  }
                >
                  <List className="h-4 w-4" />
                </ToolbarBtn>
                <ToolbarBtn
                  label="Insert Link"
                  onClick={() =>
                    insertSnippet('<a href="https://">', "</a>", "link text")
                  }
                >
                  <Link2 className="h-4 w-4" />
                </ToolbarBtn>
                <ToolbarBtn
                  label="Insert Figure Image"
                  onClick={() =>
                    insertSnippet(
                      '\n<figure>\n  <img src="',
                      '" alt="Caption" />\n  <figcaption>Photo caption here.</figcaption>\n</figure>\n',
                      "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1200&q=80"
                    )
                  }
                >
                  <ImageIcon className="h-4 w-4" />
                </ToolbarBtn>
              </div>

              {/* Write / Preview Switch */}
              <div className="flex border border-[#dddddd] bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setEditorMode("write")}
                  className={`cursor-pointer px-3 py-1 font-ui text-xs font-bold uppercase ${
                    editorMode === "write" ? "bg-black text-white" : "text-[#666666]"
                  }`}
                >
                  Write HTML
                </button>
                <button
                  type="button"
                  onClick={() => setEditorMode("preview")}
                  className={`cursor-pointer px-3 py-1 font-ui text-xs font-bold uppercase ${
                    editorMode === "preview" ? "bg-black text-white" : "text-[#666666]"
                  }`}
                >
                  Preview
                </button>
              </div>
            </div>

            {editorMode === "write" ? (
              <textarea
                ref={textareaRef}
                rows={18}
                value={contentHtml}
                onChange={(e) => setContentHtml(e.target.value)}
                className="w-full p-5 font-mono text-sm leading-relaxed text-[#222222] outline-none"
              />
            ) : (
              <div className="min-h-[420px] p-6 sm:p-8">
                <div
                  className="article-prose max-w-3xl"
                  dangerouslySetInnerHTML={{ __html: contentHtml }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Right 4 Cols: Publishing Settings, Media, Taxonomy */}
        <div className="space-y-5 lg:col-span-4">
          {/* Publishing Box */}
          <div className="border border-[#e5e5e5] bg-white p-5 space-y-4">
            <h2 className="border-b border-[#eaeaea] pb-2.5 font-display text-sm font-black uppercase tracking-wider text-black">
              Publishing
            </h2>
            <div>
              <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-[#666666]">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PostStatus)}
                className="h-10 w-full border border-[#d8d8d8] bg-white px-3 font-ui text-sm outline-none focus:border-[#504bdc]"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-[#666666]">
                Publish Date &amp; Time
              </label>
              <input
                type="datetime-local"
                value={publishedAt}
                onChange={(e) => setPublishedAt(e.target.value)}
                className="h-10 w-full border border-[#d8d8d8] px-3 font-ui text-sm outline-none focus:border-[#504bdc]"
              />
            </div>

            <div className="space-y-2.5 border-t border-[#eaeaea] pt-3">
              <label className="flex cursor-pointer items-center justify-between text-sm">
                <span className="font-ui font-semibold text-black">Pin as Hero Featured</span>
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-[#504bdc]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between text-sm">
                <span className="font-ui font-semibold text-black">
                  Show in Recommended Tab
                </span>
                <input
                  type="checkbox"
                  checked={isRecommended}
                  onChange={(e) => setIsRecommended(e.target.checked)}
                  className="h-4 w-4 accent-[#504bdc]"
                />
              </label>
            </div>
          </div>

          {/* Organization Box */}
          <div className="border border-[#e5e5e5] bg-white p-5 space-y-4">
            <h2 className="border-b border-[#eaeaea] pb-2.5 font-display text-sm font-black uppercase tracking-wider text-black">
              Taxonomy &amp; Format
            </h2>
            <div>
              <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-[#666666]">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="h-10 w-full border border-[#d8d8d8] bg-white px-3 font-ui text-sm outline-none focus:border-[#504bdc]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-[#666666]">
                Author
              </label>
              <select
                value={authorId}
                onChange={(e) => setAuthorId(Number(e.target.value))}
                className="h-10 w-full border border-[#d8d8d8] bg-white px-3 font-ui text-sm outline-none focus:border-[#504bdc]"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-[#666666]">
                Format
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(["article", "video"] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    className={`h-9 cursor-pointer border font-ui text-xs font-bold uppercase tracking-wider ${
                      format === fmt
                        ? "border-black bg-black text-white"
                        : "border-[#d8d8d8] bg-white text-black"
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            {format === "video" && (
              <div className="space-y-3 border-t border-[#eaeaea] pt-3">
                <input
                  type="text"
                  value={videoDuration}
                  onChange={(e) => setVideoDuration(e.target.value)}
                  placeholder="Duration (e.g. 07:30)"
                  className="h-10 w-full border border-[#d8d8d8] px-3 font-ui text-sm outline-none focus:border-[#504bdc]"
                />
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="Video embed URL (YouTube/Vimeo)"
                  className="h-10 w-full border border-[#d8d8d8] px-3 font-ui text-sm outline-none focus:border-[#504bdc]"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-[#666666]">
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="Community, Urbanism, Climate"
                className="h-10 w-full border border-[#d8d8d8] px-3 font-ui text-sm outline-none focus:border-[#504bdc]"
              />
            </div>
          </div>

          {/* Featured Image Box */}
          <div className="border border-[#e5e5e5] bg-white p-5 space-y-3">
            <h2 className="border-b border-[#eaeaea] pb-2.5 font-display text-sm font-black uppercase tracking-wider text-black">
              Featured Image
            </h2>
            {featuredImage && (
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#f4f4f4]">
                <img
                  src={featuredImage}
                  alt="Preview"
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <label className="flex w-full cursor-pointer items-center justify-center gap-2 border border-dashed border-[#cccccc] bg-[#fafafa] py-2 font-ui text-xs font-bold uppercase tracking-wider text-black transition-colors hover:border-[#504bdc] hover:text-[#504bdc]">
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>{uploading ? "Uploading..." : "Upload Image to Server"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleImageFileChange}
                className="hidden"
              />
            </label>
            <input
              type="url"
              value={featuredImage}
              onChange={(e) => setFeaturedImage(e.target.value)}
              placeholder="Or paste image URL (https://...)"
              className="h-10 w-full border border-[#d8d8d8] px-3 font-mono text-xs outline-none focus:border-[#504bdc]"
            />
            <input
              type="text"
              value={imageCaption}
              onChange={(e) => setImageCaption(e.target.value)}
              placeholder="Image credit / caption..."
              className="h-10 w-full border border-[#d8d8d8] px-3 font-ui text-xs outline-none focus:border-[#504bdc]"
            />
          </div>
        </div>
      </div>
    </form>
  );
}

function ToolbarBtn({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="flex h-8 w-8 cursor-pointer items-center justify-center border border-transparent text-[#333333] hover:border-[#dddddd] hover:bg-white hover:text-[#504bdc]"
    >
      {children}
    </button>
  );
}
