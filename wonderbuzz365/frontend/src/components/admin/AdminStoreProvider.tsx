"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import type {
  Article,
  Author,
  Category,
  PostEvaluationResult,
  StaticPage,
} from "@/types/news";
import { useAuth } from "@/components/providers/AuthProvider";
import { ApiError, PUBLIC_API_URL, clientApiFetch } from "@/lib/http";

export type PostStatus = "published" | "draft" | "scheduled";

export interface AdminPost extends Article {
  status: PostStatus;
}

export interface AdminUser extends Author {
  email: string;
  post_count?: number;
  system_role: "admin" | "editor" | "author" | "reader";
  status: "active" | "suspended";
}

export type MemberProfile = Pick<AdminUser, "name" | "avatar_url" | "bio">;

export interface AdminSubscriber {
  id: number;
  email: string;
  status: "active" | "unsubscribed";
  source: string;
  subscribed_at: string;
}

export interface AdminAdSlot {
  slotId: string;
  name: string;
  page: "Global" | "Homepage" | "Article" | "Category" | "Search";
  dimensions: string;
  provider: "Google AdSense" | "Google Ad Manager" | "Custom HTML";
  enabled: boolean;
  code: string;
}

export interface AdminStats {
  total_posts: number;
  published_posts: number;
  draft_posts: number;
  scheduled_posts: number;
  total_views: number;
  active_subscribers: number;
  total_subscribers: number;
  active_ad_slots: number;
  total_ad_slots: number;
  category_post_counts: { category_id: number; post_count: number }[];
}

interface AdminState {
  stats: AdminStats | null;
  topPosts: AdminPost[];
  postAuthors: Author[];
  posts: AdminPost[];
  categories: Category[];
  users: AdminUser[];
  subscribers: AdminSubscriber[];
  pages: StaticPage[];
  adSlots: AdminAdSlot[];
}

const emptyState: AdminState = {
  stats: null,
  topPosts: [],
  postAuthors: [],
  posts: [],
  categories: [],
  users: [],
  subscribers: [],
  pages: [],
  adSlots: [],
};

interface AdminContextValue extends AdminState {
  hydrated: boolean;
  loading: boolean;
  apiConnected: boolean;
  dataReady: boolean;
  refreshAll: () => Promise<void>;
  savePost: (post: Omit<AdminPost, "id"> & { id?: number }, onSlugConflict?: (err: ApiError) => void) => Promise<AdminPost | null>;
  deletePost: (id: number) => Promise<boolean>;
  updatePostQuick: (post: AdminPost, patch: Partial<AdminPost>) => Promise<AdminPost | null>;
  saveCategory: (cat: Omit<Category, "id" | "post_count"> & { id?: number }) => Promise<void>;
  deleteCategory: (id: number) => Promise<boolean>;
  updateAdSlot: (slotId: string, patch: Partial<AdminAdSlot>) => Promise<void>;
  addSubscriber: (email: string) => Promise<void>;
  toggleSubscriberStatus: (id: number) => Promise<void>;
  deleteSubscriber: (id: number) => Promise<void>;
  saveStaticPage: (page: StaticPage) => Promise<void>;
  saveUser: (user: Omit<AdminUser, "id"> & { password: string }) => Promise<boolean>;
  updateUserRole: (id: number, role: AdminUser["system_role"]) => Promise<void>;
  updateUserProfile: (id: number, profile: MemberProfile) => Promise<boolean>;
  deleteUser: (id: number) => Promise<void>;
  uploadMedia: (file: File) => Promise<string | null>;
  evaluatePost: (input: {
    title: string;
    excerpt: string;
    content_html: string;
  }) => Promise<PostEvaluationResult | null>;
  notify: (msg: string, isError?: boolean) => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminStoreProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  return (
    <AdminSessionStore key={user ? `${user.id}:${user.system_role}` : "guest"}>
      {children}
    </AdminSessionStore>
  );
}

function AdminSessionStore({ children }: { children: React.ReactNode }) {
  const { user, isStaff, refreshUser } = useAuth();
  const [state, setState] = useState<AdminState>(emptyState);
  const [hydrated, setHydrated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiConnected, setApiConnected] = useState(false);
  const [toast, setToast] = useState<{ msg: string; isError: boolean } | null>(null);

  const notify = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const refreshAll = useCallback(async () => {
    if (!user || !isStaff) {
      setHydrated(true);
      return;
    }

    setLoading(true);
    try {
      const [posts, topPosts, stats, categories, adSlots, subscribers, pages, users, postAuthors] = await Promise.all([
        clientApiFetch<AdminPost[]>("/api/v1/admin/posts?limit=10"),
        clientApiFetch<AdminPost[]>("/api/v1/admin/posts?status=published&sort=views&limit=5"),
        clientApiFetch<AdminStats>("/api/v1/admin/stats"),
        clientApiFetch<Category[]>("/api/v1/categories"),
        clientApiFetch<AdminAdSlot[]>("/api/v1/admin/ads"),
        clientApiFetch<AdminSubscriber[]>("/api/v1/admin/subscribers"),
        clientApiFetch<StaticPage[]>("/api/v1/admin/pages"),
        clientApiFetch<AdminUser[]>("/api/v1/admin/users"),
        clientApiFetch<Author[]>("/api/v1/admin/post-authors"),
      ]);
      setState({
        posts: posts.data,
        topPosts: topPosts.data,
        stats: stats.data,
        categories: categories.data,
        adSlots: adSlots.data,
        subscribers: subscribers.data,
        pages: pages.data,
        users: users.data,
        postAuthors: postAuthors.data,
      });
      setApiConnected(true);
    } catch (err) {
      setApiConnected(false);
      if (err instanceof ApiError) {
        notify(err.message, true);
      } else {
        notify("Could not load newsroom data", true);
      }
    } finally {
      setLoading(false);
      setHydrated(true);
    }
  }, [user, isStaff, notify]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void refreshAll();
    }, 0);
    return () => clearTimeout(timer);
  }, [refreshAll]);

  const handleApiError = useCallback(
    (err: unknown, fallbackMsg: string) => {
      if (err instanceof ApiError) {
        notify(err.message, true);
      } else {
        notify(fallbackMsg, true);
      }
    },
    [notify]
  );

  const savePost = useCallback(
    async (input: Omit<AdminPost, "id"> & { id?: number }, onSlugConflict?: (err: ApiError) => void): Promise<AdminPost | null> => {
      const payload = {
        title: input.title,
        seoTitle: input.seoTitle,
        slug: input.slug,
        excerpt: input.excerpt,
        content_html: input.content_html,
        featured_image: input.featured_image,
        image_caption: input.image_caption,
        format: input.format,
        video_duration: input.video_duration || "",
        video_url: input.video_url || "",
        status: input.status,
        is_featured: input.is_featured,
        is_recommended: input.is_recommended,
        author_id: input.author.id,
        category_id: input.category.id,
        published_at: input.published_at,
        tags: input.tags.map((t) => t.name),
      };

      try {
        const res = input.id
          ? await clientApiFetch<AdminPost>(`/api/v1/admin/posts/${input.id}`, {
              method: "PUT",
              body: JSON.stringify(payload),
            })
          : await clientApiFetch<AdminPost>("/api/v1/admin/posts", {
              method: "POST",
              body: JSON.stringify(payload),
            });

        const saved = res.data;
        setState((prev) => ({
          ...prev,
          posts: input.id
            ? prev.posts.map((p) => (p.id === input.id ? saved : p))
            : [saved, ...prev.posts],
        }));
        notify(input.id ? "Article updated in MySQL" : "New article saved to MySQL");
        void refreshAll();
        return saved;
      } catch (err) {
        if (err instanceof ApiError && err.code === "POST_SLUG_TAKEN" && onSlugConflict) {
          onSlugConflict(err);
        } else {
          handleApiError(err, "Failed to save article");
        }
        return null;
      }
    },
    [notify, handleApiError, refreshAll]
  );

  const deletePost = useCallback(
    async (id: number) => {
      try {
        await clientApiFetch(`/api/v1/admin/posts/${id}`, { method: "DELETE" });
        setState((prev) => ({ ...prev, posts: prev.posts.filter((p) => p.id !== id) }));
        notify("Article deleted from MySQL");
        void refreshAll();
        return true;
      } catch (err) {
        handleApiError(err, "Failed to delete article");
        return false;
      }
    },
    [notify, handleApiError, refreshAll]
  );

  const updatePostQuick = useCallback(
    async (post: AdminPost, patch: Partial<AdminPost>) => {
      try {
        const res = await clientApiFetch<AdminPost>(`/api/v1/admin/posts/${post.id}`);
        return await savePost({ ...res.data, ...patch });
      } catch (err) {
        handleApiError(err, "Could not load the article");
        return null;
      }
    },
    [handleApiError, savePost]
  );

  const saveCategory = useCallback(
    async (input: Omit<Category, "id" | "post_count"> & { id?: number }) => {
      try {
        const res = input.id
          ? await clientApiFetch<Category>(`/api/v1/admin/categories/${input.id}`, {
              method: "PUT",
              body: JSON.stringify(input),
            })
          : await clientApiFetch<Category>("/api/v1/admin/categories", {
              method: "POST",
              body: JSON.stringify(input),
            });
        const saved = res.data;
        setState((prev) => ({
          ...prev,
          categories: input.id
            ? prev.categories.map((c) => (c.id === input.id ? { ...c, ...saved } : c))
            : [...prev.categories, saved],
        }));
        notify(input.id ? "Category updated in MySQL" : "Category created in MySQL");
      } catch (err) {
        handleApiError(err, "Failed to save category");
      }
    },
    [notify, handleApiError]
  );

  const deleteCategory = useCallback(
    async (id: number): Promise<boolean> => {
      try {
        await clientApiFetch(`/api/v1/admin/categories/${id}`, { method: "DELETE" });
        setState((prev) => ({
          ...prev,
          categories: prev.categories.filter((c) => c.id !== id),
        }));
        notify("Category deleted from MySQL");
        return true;
      } catch (err) {
        handleApiError(err, "Cannot delete category");
        return false;
      }
    },
    [notify, handleApiError]
  );

  const updateAdSlot = useCallback(
    async (slotId: string, patch: Partial<AdminAdSlot>) => {
      const existing = state.adSlots.find((s) => s.slotId === slotId);
      if (!existing) return;
      const next = { ...existing, ...patch };
      try {
        await clientApiFetch(`/api/v1/admin/ads/${encodeURIComponent(slotId)}`, {
          method: "PUT",
          body: JSON.stringify({
            provider: next.provider,
            enabled: next.enabled,
            code: next.code,
          }),
        });
        setState((prev) => ({
          ...prev,
          adSlots: prev.adSlots.map((s) => (s.slotId === slotId ? next : s)),
        }));
        notify("Ad slot updated in MySQL");
      } catch (err) {
        handleApiError(err, "Failed to update ad slot");
      }
    },
    [state.adSlots, notify, handleApiError]
  );

  const addSubscriber = useCallback(
    async (email: string) => {
      try {
        await clientApiFetch("/api/v1/admin/subscribers", {
          method: "POST",
          body: JSON.stringify({ email }),
        });
        const listRes = await clientApiFetch<AdminSubscriber[]>("/api/v1/admin/subscribers");
        setState((prev) => ({ ...prev, subscribers: listRes.data }));
        notify("Subscriber added to MySQL");
      } catch (err) {
        handleApiError(err, "Failed to add subscriber");
      }
    },
    [notify, handleApiError]
  );

  const toggleSubscriberStatus = useCallback(
    async (id: number) => {
      try {
        await clientApiFetch(`/api/v1/admin/subscribers/${id}/toggle`, { method: "PATCH" });
        setState((prev) => ({
          ...prev,
          subscribers: prev.subscribers.map((s) =>
            s.id === id
              ? { ...s, status: s.status === "active" ? "unsubscribed" : "active" }
              : s
          ),
        }));
        notify("Subscriber status updated");
      } catch (err) {
        handleApiError(err, "Failed to toggle subscriber status");
      }
    },
    [notify, handleApiError]
  );

  const deleteSubscriber = useCallback(
    async (id: number) => {
      try {
        await clientApiFetch(`/api/v1/admin/subscribers/${id}`, { method: "DELETE" });
        setState((prev) => ({
          ...prev,
          subscribers: prev.subscribers.filter((s) => s.id !== id),
        }));
        notify("Subscriber deleted");
      } catch (err) {
        handleApiError(err, "Failed to delete subscriber");
      }
    },
    [notify, handleApiError]
  );

  const saveStaticPage = useCallback(
    async (page: StaticPage) => {
      try {
        await clientApiFetch(`/api/v1/admin/pages/${encodeURIComponent(page.slug)}`, {
          method: "PUT",
          body: JSON.stringify({
            title: page.title,
            subtitle: page.subtitle,
            content_html: page.content_html,
          }),
        });
        setState((prev) => ({
          ...prev,
          pages: prev.pages.map((p) => (p.slug === page.slug ? page : p)),
        }));
        notify(`Saved “${page.title}” to MySQL`);
      } catch (err) {
        handleApiError(err, "Failed to save static page");
      }
    },
    [notify, handleApiError]
  );

  const saveUser = useCallback(
    async (input: Omit<AdminUser, "id"> & { password: string }): Promise<boolean> => {
      if (user?.system_role !== "admin" && user?.system_role !== "author") return false;
      try {
        const { data: saved } = await clientApiFetch<AdminUser>("/api/v1/admin/users", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setState((prev) => ({
          ...prev,
          users: [...prev.users, saved],
        }));
        notify("Team member added");
        void refreshAll();
        return true;
      } catch (err) {
        handleApiError(err, "Failed to save team member");
        return false;
      }
    },
    [user, notify, handleApiError, refreshAll]
  );

  const updateUserRole = useCallback(
    async (id: number, role: AdminUser["system_role"]) => {
      if (user?.system_role !== "admin" || user.id === id) return;
      try {
        const { data } = await clientApiFetch<{ system_role: AdminUser["system_role"] }>(`/api/v1/admin/users/${id}/role`, {
          method: "PATCH",
          body: JSON.stringify({ system_role: role }),
        });
        setState((prev) => ({
          ...prev,
          users: prev.users.map((member) => member.id === id ? { ...member, system_role: data.system_role } : member),
        }));
        notify("Role updated");
        void refreshAll();
      } catch (err) {
        handleApiError(err, "Failed to update role");
      }
    },
    [user, notify, handleApiError, refreshAll]
  );

  const updateUserProfile = useCallback(
    async (id: number, profile: MemberProfile): Promise<boolean> => {
      if (user?.system_role !== "admin" && user?.id !== id) return false;
      try {
        const { data } = await clientApiFetch<MemberProfile>(`/api/v1/admin/users/${id}/profile`, {
          method: "PATCH",
          body: JSON.stringify(profile),
        });
        setState((prev) => ({
          ...prev,
          users: prev.users.map((member) => member.id === id ? { ...member, ...data } : member),
        }));
        notify("Profile updated");
        // The signed-in member's name and photo are also shown in the header.
        if (user.id === id) void refreshUser();
        else void refreshAll();
        return true;
      } catch (err) {
        handleApiError(err, "Failed to update the profile");
        return false;
      }
    },
    [user, notify, handleApiError, refreshAll, refreshUser]
  );

  const deleteUser = useCallback(
    async (id: number) => {
      if (user?.system_role !== "admin" || user.id === id) return;
      try {
        await clientApiFetch(`/api/v1/admin/users/${id}`, { method: "DELETE" });
        setState((prev) => ({ ...prev, users: prev.users.filter((u) => u.id !== id) }));
        notify("Team member removed");
        void refreshAll();
      } catch (err) {
        handleApiError(err, "Cannot delete team member");
      }
    },
    [user, notify, handleApiError, refreshAll]
  );

  const uploadMedia = useCallback(
    async (file: File): Promise<string | null> => {
      try {
        const form = new FormData();
        form.append("file", file);
        const res = await clientApiFetch<{ url: string; path: string }>(
          "/api/v1/admin/media/upload",
          { method: "POST", body: form }
        );
        notify("Image uploaded to Go backend");
        return PUBLIC_API_URL ? res.data.url : res.data.path;
      } catch (err) {
        handleApiError(err, "Failed to upload image");
        return null;
      }
    },
    [notify, handleApiError]
  );

  const evaluatePost = useCallback(
    async (input: {
      title: string;
      excerpt: string;
      content_html: string;
    }): Promise<PostEvaluationResult | null> => {
      try {
        const res = await clientApiFetch<PostEvaluationResult>(
          "/api/v1/admin/posts/evaluate",
          {
            method: "POST",
            body: JSON.stringify(input),
          }
        );
        notify(
          res.data.passed
            ? `Quality check PASSED (${res.data.overall_percent.toFixed(1)}%)`
            : `Quality check FAILED (${res.data.overall_percent.toFixed(1)}% < ${res.data.threshold}%)`,
          !res.data.passed
        );
        return res.data;
      } catch (err) {
        handleApiError(err, "Failed to evaluate article quality");
        return null;
      }
    },
    [notify, handleApiError]
  );

  return (
    <AdminContext.Provider
      value={{
        ...state,
        hydrated,
        loading,
        apiConnected,
        dataReady: state.stats !== null,
        refreshAll,
        savePost,
        deletePost,
        updatePostQuick,
        saveCategory,
        deleteCategory,
        updateAdSlot,
        addSubscriber,
        toggleSubscriberStatus,
        deleteSubscriber,
        saveStaticPage,
        saveUser,
        updateUserRole,
        updateUserProfile,
        deleteUser,
        uploadMedia,
        evaluatePost,
        notify,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 border px-4 py-3 font-ui text-xs font-semibold shadow-2xl ${
            toast.isError
              ? "border-red-300 bg-red-950 text-white"
              : "border-white/15 bg-black text-white"
          }`}
        >
          {toast.isError ? (
            <AlertCircle className="h-4 w-4 text-red-400" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-[#e4a41e]" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}
    </AdminContext.Provider>
  );
}

export function useAdminStore() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdminStore must be used inside AdminStoreProvider");
  return ctx;
}
