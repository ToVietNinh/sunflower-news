"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  Loader2,
  Save,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import { ArticleVisualEditor, safeWebURL, supportsVisualEditing } from "@/components/admin/ArticleVisualEditor";
import { useAuth } from "@/components/providers/AuthProvider";
import { clientApiFetch } from "@/lib/http";
import type { ArticleFormat, PostEvaluationResult } from "@/types/news";
import {
  useAdminStore,
  type AdminPost,
  type PostStatus,
} from "@/components/admin/AdminStoreProvider";
import { getAuthorRoleLabel } from "@/lib/article-author";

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

const CRITERIA_LABELS_VI: Record<string, string> = {
  "headline and lead": "Tiêu đề và mở bài",
  "clarity and structure": "Độ rõ ràng và cấu trúc",
  "evidence and attribution": "Bằng chứng và dẫn nguồn",
  "context and balance": "Bối cảnh và cân bằng",
  "precision and consistency": "Độ chính xác và nhất quán",
  "editorial tone": "Giọng văn báo chí",
};

function localDateTime(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function getCriterionLabelVi(name: string): string {
  return CRITERIA_LABELS_VI[name.trim().toLowerCase()] ?? name;
}

interface PostEditorFormProps {
  initialPost?: AdminPost;
}

export function PostEditorForm({ initialPost }: PostEditorFormProps) {
  const router = useRouter();
  const { categories, postAuthors, savePost, deletePost, uploadMedia, evaluatePost } = useAdminStore();
  const { user } = useAuth();
  const isAuthor = user?.system_role === "author";
  const readOnly = isAuthor && initialPost != null && initialPost.author.id !== user.id;
  // Authors cannot take a live article down to draft and publish it again in another month.
  const statusLocked = isAuthor && initialPost?.status === "published";
  const authors = initialPost && !postAuthors.some((author) => author.id === initialPost.author.id)
    ? [initialPost.author, ...postAuthors]
    : postAuthors;
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evaluationState, setEvaluation] = useState<{ source: string; result: PostEvaluationResult } | null>(null);

  const [seoTitle, setSeoTitle] = useState(initialPost?.seoTitle ?? "");
  const [title, setTitle] = useState(initialPost?.title ?? "");
  const [slug, setSlug] = useState(initialPost?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initialPost));
  const slugInput = React.useRef<HTMLInputElement>(null);
  const [slugConflict, setSlugConflict] = useState<{ slug: string; postId?: number } | null>(null);
  const finalSlug = slug.trim() || slugify(title);
  const conflict = slugConflict?.slug === finalSlug ? slugConflict : null;
  const [excerpt, setExcerpt] = useState(initialPost?.excerpt ?? "");
  const [contentHtml, setContentHtml] = useState(initialPost?.content_html ?? "");
  const [status, setStatus] = useState<PostStatus>(initialPost?.status ?? "draft");
  const [categoryId, setCategoryId] = useState<number>(
    initialPost?.category.id ?? categories[0]?.id ?? 0
  );
  const [authorId, setAuthorId] = useState<number>(
    initialPost?.author.id ?? user?.id ?? authors[0]?.id ?? 0
  );
  const [format, setFormat] = useState<ArticleFormat>(initialPost?.format ?? "article");
  const [videoDuration, setVideoDuration] = useState(initialPost?.video_duration ?? "");
  const [videoUrl, setVideoUrl] = useState(initialPost?.video_url ?? "");
  const [featuredImage, setFeaturedImage] = useState(
    initialPost?.featured_image ??
      "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1200&q=80"
  );
  const [imageSize, setImageSize] = useState<{ src: string; width: number } | null>(null);
  const [imageCaption, setImageCaption] = useState(initialPost?.image_caption ?? "");
  const [tagsInput, setTagsInput] = useState(
    initialPost?.tags.map((t) => t.name).join(", ") ?? "Community, Local"
  );
  const [isFeatured, setIsFeatured] = useState(initialPost?.is_featured ?? false);
  const [isRecommended, setIsRecommended] = useState(initialPost?.is_recommended ?? false);
  const [originalLocalTime] = useState(() => localDateTime(initialPost?.published_at));
  const [publishedAt, setPublishedAt] = useState(originalLocalTime);
  const [editorMode, setEditorMode] = useState<"write" | "html" | "preview">(
    () => supportsVisualEditing(initialPost?.content_html ?? "") ? "write" : "html"
  );
  const canEditVisually = useMemo(() => supportsVisualEditing(contentHtml), [contentHtml]);
  const [previewHTML, setPreviewHTML] = useState("");
  const [previewing, setPreviewing] = useState(false);
  const [error, setError] = useState("");
  const evaluationSource = JSON.stringify([title, excerpt, contentHtml]);
  const evaluation = evaluationState?.source === evaluationSource ? evaluationState.result : null;

  const readingTime = useMemo(() => estimateReadingMinutes(contentHtml), [contentHtml]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || saving) return;
    setError("");
    if (!title.trim()) {
      setError("Headline is required.");
      return;
    }
    const imageURL = featuredImage.trim();
    if (imageURL && !safeWebURL(imageURL)) {
      setError("Enter an HTTP or HTTPS address for the featured image, or upload an image.");
      return;
    }
    const chosenCat = categories.find((c) => c.id === categoryId) ?? categories[0];
    const chosenAuthor = authors.find((author) => author.id === authorId);
    const date = new Date(publishedAt);
    if (!chosenCat || !chosenAuthor) {
      setError("Select a category and an author before saving.");
      return;
    }
    if (Number.isNaN(date.getTime())) {
      setError("A valid publication time is required.");
      return;
    }
    const publicationTime = initialPost && publishedAt === originalLocalTime
      ? initialPost.published_at
      : date.toISOString();
    if (status === "scheduled" && new Date(publicationTime).getTime() <= Date.now()) {
      setError("Choose a publication time in the future.");
      return;
    }
    const parsedTags = tagsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name, idx) => ({ id: idx + 1, name, slug: slugify(name) }));

    setSaving(true);
    const saved = await savePost({
      id: initialPost?.id,
      title: title.trim(),
      seoTitle: seoTitle.trim(),
      slug: finalSlug,
      excerpt: excerpt.trim() || title.trim(),
      content_html: contentHtml,
      featured_image: imageURL,
      image_caption: imageCaption.trim(),
      format,
      video_duration: format === "video" ? videoDuration.trim() || "05:00" : undefined,
      video_url: format === "video" ? videoUrl.trim() : undefined,
      is_featured: isFeatured,
      is_recommended: isRecommended,
      is_exclusive: false,
      view_count: initialPost?.view_count ?? 0,
      reading_time_min: readingTime,
      published_at: publicationTime,
      author: chosenAuthor,
      category: chosenCat,
      tags: parsedTags,
      status,
    }, (err) => {
      setSlugConflict({ slug: finalSlug, postId: err.existingPostId });
      slugInput.current?.focus();
    });

    if (saved) {
      router.push("/admin/posts");
    } else {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initialPost) return;
    if (window.confirm(`Delete “${initialPost.title}”? This cannot be undone.`)) {
      if (await deletePost(initialPost.id)) router.push("/admin/posts");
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

  const handleEvaluateQuality = async () => {
    setError("");
    setEvaluation(null);
    setEvaluating(true);
    const res = await evaluatePost({
      title: title.trim() || "Untitled Article",
      excerpt: excerpt.trim(),
      content_html: contentHtml,
    });
    if (res) {
      setEvaluation({ source: evaluationSource, result: res });
    }
    setEvaluating(false);
  };

  const showPreview = async () => {
    setError("");
    setPreviewing(true);
    try {
      const response = await clientApiFetch<{ content_html: string }>("/api/v1/admin/posts/preview", {
        method: "POST",
        body: JSON.stringify({ content_html: contentHtml }),
      });
      setPreviewHTML(response.data.content_html);
      setEditorMode("preview");
    } catch {
      setError("Could not prepare the article preview.");
    } finally {
      setPreviewing(false);
    }
  };

  if (readOnly) {
    return (
      <div className="space-y-3">
        <h1 className="font-display text-xl font-bold">{initialPost.title}</h1>
        <p>This article belongs to {initialPost.author.name}. You can edit only your own articles.</p>
        <Link href="/admin/posts" className="underline">Back to articles</Link>
      </div>
    );
  }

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
            type="button"
            onClick={handleEvaluateQuality}
            disabled={evaluating || saving}
            className="inline-flex cursor-pointer items-center gap-2 border border-[#504bdc] bg-white px-4 py-2.5 font-ui text-xs font-bold uppercase tracking-wider text-[#504bdc] transition-colors hover:bg-[#504bdc] hover:text-white disabled:opacity-60"
          >
            {evaluating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>{evaluating ? "Evaluating..." : "Check Quality"}</span>
          </button>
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

      {evaluation && (
        <div
          className={`border bg-white p-5 ${
            evaluation.passed ? "border-emerald-300" : "border-red-300"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#eaeaea] pb-4">
            <div className="flex items-center gap-3">
              {evaluation.passed ? (
                <span className="inline-flex items-center gap-1.5 bg-emerald-600 px-3 py-1 font-ui text-xs font-extrabold uppercase tracking-widest text-white">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  ĐẠT
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 bg-red-600 px-3 py-1 font-ui text-xs font-extrabold uppercase tracking-widest text-white">
                  <XCircle className="h-3.5 w-3.5" />
                  KHÔNG ĐẠT
                </span>
              )}
              <div>
                <h2 className="font-display text-base font-black text-black">
                  Điểm đánh giá chất lượng bài viết:{" "}
                  <span
                    className={
                      evaluation.passed ? "text-emerald-700" : "text-red-700"
                    }
                  >
                    {evaluation.overall_percent.toFixed(2)}%
                  </span>
                </h2>
                <p className="font-ui text-xs text-[#666666]">
                  Ngưỡng đạt: {evaluation.threshold}% &bull; Điểm:{" "}
                  {evaluation.overall_score_0_20.toFixed(2)} / 20 &bull; Giám khảo:{" "}
                  <span className="font-mono">{evaluation.model}</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setEvaluation(null)}
              className="cursor-pointer font-ui text-xs font-bold uppercase tracking-wider text-[#777777] hover:text-black"
            >
              Đóng
            </button>
          </div>

          <div className="mt-4">
            <div className="relative h-2.5 w-full overflow-hidden bg-[#eeeeee]">
              <div
                className={`h-full transition-all ${
                  evaluation.passed ? "bg-emerald-600" : "bg-red-600"
                }`}
                style={{
                  width: `${Math.min(100, Math.max(0, evaluation.overall_percent))}%`,
                }}
              />
              <div
                title={`Ngưỡng đạt ${evaluation.threshold}%`}
                className="absolute top-0 bottom-0 w-0.5 bg-black"
                style={{ left: `${Math.min(100, evaluation.threshold)}%` }}
              />
            </div>
          </div>

          {evaluation.analysis && (
            <div className="mt-4 border border-[#eaeaea] bg-[#fafafa] p-3.5">
              <p className="mb-1 font-ui text-[11px] font-bold uppercase tracking-wider text-[#666666]">
                Phân tích của giám khảo
              </p>
              <p className="whitespace-pre-line font-serif text-sm leading-relaxed text-[#222222]">
                {evaluation.analysis}
              </p>
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {evaluation.criteria.map((c) => {
              const criterionPassed = c.percent >= evaluation.threshold;
              return (
                <div
                  key={c.name}
                  className="border border-[#eaeaea] bg-white p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-ui text-xs font-bold text-black">
                      {getCriterionLabelVi(c.name)}
                    </span>
                    <span
                      className={`shrink-0 font-mono text-xs font-bold ${
                        criterionPassed ? "text-emerald-700" : "text-red-600"
                      }`}
                    >
                      {c.percent.toFixed(0)}%
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between font-ui text-[11px] text-[#777777]">
                    <span>Điểm {c.raw_score}/20</span>
                  </div>
                </div>
              );
            })}
          </div>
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
              <label htmlFor="seo-title" className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-black">SEO title (optional)</label>
              <input id="seo-title" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} maxLength={255}
                placeholder="Leave blank to shorten the headline automatically"
                className="w-full border border-[#d8d8d8] px-4 py-3 outline-none focus:border-[#504bdc]" />
              <p className="mt-1 text-xs text-[#777777]">Aim for fewer than 60 characters. The article headline stays unchanged.</p>
            </div>

            <div>
              <label htmlFor="post-slug" className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-[#666666]">
                URL Slug
              </label>
              <div className="flex items-center border border-[#d8d8d8] bg-[#fafafa] focus-within:border-[#504bdc]">
                <span className="px-3 font-mono text-xs text-[#888888]">
                  wonderbuzz365.com/
                </span>
                <input
                  ref={slugInput}
                  id="post-slug"
                  aria-invalid={Boolean(conflict)}
                  aria-describedby={conflict ? "slug-conflict" : undefined}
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
              {conflict && (
                <div id="slug-conflict" role="alert" className="mt-2 text-sm text-red-700">
                  This URL is already in use. Your changes haven’t been saved.{" "}
                  {conflict.postId && (
                    <Link href={`/admin/posts/${conflict.postId}`} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                      Open the existing article in a new tab
                    </Link>
                  )}
                  <p>For a different article, change the URL slug above and save again.</p>
                </div>
              )}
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

          <section aria-labelledby="article-body-title" className="min-w-0 border border-[#e5e5e5] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-4 py-2.5">
              <h2 id="article-body-title" className="font-display text-sm font-bold">Article Body</h2>
              <div className="flex gap-1" role="group" aria-label="Article editor view">
                {(["write", "preview", "html"] as const).map((mode) => (
                  <button
                    type="button"
                    key={mode}
                    aria-pressed={editorMode === mode}
                    disabled={(mode === "write" && !canEditVisually) || (mode === "preview" && previewing)}
                    onClick={() => mode === "preview" ? void showPreview() : setEditorMode(mode)}
                    className={`cursor-pointer rounded-sm px-3 py-1.5 font-ui text-xs font-semibold disabled:opacity-50 ${editorMode === mode ? "bg-black text-white" : "text-muted hover:bg-[#f3f3f3]"}`}
                  >
                    {mode === "write" ? "Write" : mode === "html" ? "HTML" : previewing ? "Preparing…" : "Preview"}
                  </button>
                ))}
              </div>
            </div>
            {canEditVisually && (
              <div hidden={editorMode !== "write"}>
                <ArticleVisualEditor value={contentHtml} onChange={setContentHtml} uploadImage={uploadMedia} />
              </div>
            )}
            {editorMode === "html" && (
              <>
                {!canEditVisually && (
                  <p className="border-b border-hairline px-4 py-2 font-ui text-xs text-muted">
                    This article uses HTML that cannot be edited in the visual editor.
                  </p>
                )}
                <textarea
                  aria-label="Article body HTML"
                  rows={18}
                  value={contentHtml}
                  onChange={(event) => setContentHtml(event.target.value)}
                  className="w-full p-5 font-mono text-sm leading-relaxed text-[#222222] outline-none"
                />
              </>
            )}
            {editorMode === "preview" && (
              <div className="min-h-[420px] p-6 sm:p-8">
                <div className="article-prose max-w-3xl" dangerouslySetInnerHTML={{ __html: previewHTML }} />
              </div>
            )}
          </section>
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
                disabled={statusLocked}
                onChange={(e) => setStatus(e.target.value as PostStatus)}
                className="h-10 w-full border border-[#d8d8d8] bg-white px-3 font-ui text-sm outline-none focus:border-[#504bdc]"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="scheduled">Scheduled</option>
              </select>
              {isAuthor && status === "published" && (
                <p className="mt-1.5 font-ui text-xs text-[#666666]">
                  {statusLocked
                    ? "This article is live. Your changes appear on the site as soon as you save."
                    : "The article goes live as soon as you save. After that, you can edit or delete it but not change its date or return it to draft."}
                </p>
              )}
            </div>

            {/* The server sets the time when an author publishes. */}
            {(!isAuthor || status === "scheduled") && (
              <div>
                <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-[#666666]">
                  Publish Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={publishedAt}
                  onChange={(e) => setPublishedAt(e.target.value)}
                  className="h-10 w-full border border-[#d8d8d8] px-3 font-ui text-sm outline-none focus:border-[#504bdc]"
                />
              </div>
            )}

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
                disabled={isAuthor}
                onChange={(e) => setAuthorId(Number(e.target.value))}
                className="h-10 w-full border border-[#d8d8d8] bg-white px-3 font-ui text-sm outline-none focus:border-[#504bdc]"
              >
                {authors.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({getAuthorRoleLabel(u)})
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
                  key={featuredImage}
                  src={featuredImage}
                  onLoad={(event) => setImageSize({ src: featuredImage, width: event.currentTarget.naturalWidth })}
                  onError={() => setImageSize(null)}
                  alt="Preview"
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            {imageSize?.src === featuredImage && imageSize.width > 0 && imageSize.width < 1200 && (
              <p role="status" className="font-ui text-xs text-amber-800">
                This image is {imageSize.width}px wide. For Google Discover, choose a relevant original image at least 1200px wide.
              </p>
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
              type="text"
              inputMode="url"
              aria-label="Featured image address"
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
