"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useAdminStore } from "@/components/admin/AdminStoreProvider";
import { PostEditorForm } from "@/components/admin/PostEditorForm";

export default function AdminEditPostPage() {
  const params = useParams<{ id: string }>();
  const { posts, hydrated } = useAdminStore();
  const numericId = Number(params.id);
  const found = posts.find((p) => p.id === numericId);

  if (!hydrated && !found) {
    return <p className="py-16 text-center font-ui text-sm text-[#777777]">Loading editor...</p>;
  }

  if (!found) {
    return (
      <div className="border border-[#e5e5e5] bg-white p-12 text-center">
        <h1 className="font-display text-2xl font-black text-black">Article not found</h1>
        <Link
          href="/admin/posts"
          className="mt-4 inline-block bg-black px-5 py-2.5 font-ui text-xs font-bold uppercase tracking-wider text-white"
        >
          Back to Articles
        </Link>
      </div>
    );
  }

  return <PostEditorForm initialPost={found} />;
}
