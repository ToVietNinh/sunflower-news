"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PostEditorForm } from "@/components/admin/PostEditorForm";
import type { AdminPost } from "@/components/admin/AdminStoreProvider";
import { ApiError, clientApiFetch } from "@/lib/http";

export default function AdminEditPostPage() {
  const { id } = useParams<{ id: string }>();
  const [loaded, setLoaded] = useState<{ id: string; post?: AdminPost; error?: string }>();

  useEffect(() => {
    const controller = new AbortController();
    void clientApiFetch<AdminPost>(`/api/v1/admin/posts/${encodeURIComponent(id)}`, {
      signal: controller.signal,
    }).then((res) => {
      if (!controller.signal.aborted) setLoaded({ id, post: res.data });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setLoaded({ id, error: error instanceof ApiError && error.status === 404
          ? "Article not found."
          : "Could not load the article." });
      }
    });
    return () => controller.abort();
  }, [id]);

  if (loaded?.id !== id) {
    return <p role="status" className="py-16 text-center text-sm">Loading editor…</p>;
  }
  if (!loaded.post) {
    return (
      <div className="space-y-4 border border-[#e5e5e5] bg-white p-12 text-center">
        <p role="alert" className="font-display text-xl font-bold">{loaded.error}</p>
        <Link href="/admin/posts" className="underline">Back to Articles</Link>
      </div>
    );
  }
  return <PostEditorForm key={id} initialPost={loaded.post} />;
}
