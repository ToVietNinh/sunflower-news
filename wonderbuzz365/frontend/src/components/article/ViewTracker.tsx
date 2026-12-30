"use client";

import { useEffect } from "react";
import { clientApiFetch } from "@/lib/http";

export function ViewTracker({ slug }: { slug: string }) {
  useEffect(() => {
    void clientApiFetch(`/api/v1/posts/${encodeURIComponent(slug)}/view`, {
      method: "POST",
    }).catch(() => {
      // Ignore if backend is offline
    });
  }, [slug]);

  return null;
}
