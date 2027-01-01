// Empty string uses the same-origin Next.js runtime proxy (/api/v1/* -> NEXT_INTERNAL_API_URL).
export const PUBLIC_API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

export const INTERNAL_API_URL = (
  process.env.NEXT_INTERNAL_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://127.0.0.1:8080"
).replace(/\/$/, "");

const TOKEN_STORAGE_KEY = "sunflower_auth_token_v1";

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string, readonly existingPostId?: number) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined" || !PUBLIC_API_URL) return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (token && PUBLIC_API_URL) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export interface ApiEnvelope<T> {
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
  error?: {
    code: string;
    message: string;
    existing_post_id?: number;
  };
}

/**
 * Browser-side fetch wrapper targeting the Go REST API.
 * Sends HttpOnly cookies (`credentials: "include"`) plus Bearer token fallback.
 */
export async function clientApiFetch<T>(
  path: string,
  init: RequestInit = {}
): Promise<ApiEnvelope<T>> {
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const token = getStoredToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${PUBLIC_API_URL}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });

  const payload = (await res.json().catch(() => ({}))) as ApiEnvelope<T>;
  if (!res.ok) {
    throw new ApiError(
      res.status,
      payload.error?.code || "REQUEST_FAILED",
      payload.error?.message || `Request failed with status ${res.status}`,
      payload.error?.existing_post_id
    );
  }
  return payload;
}

/**
 * Server-side fetch helper for Next.js Server Components.
 * Returns null for missing resources and raises errors for service failures.
 */
export async function serverApiGet<T>(
  path: string,
  timeoutMs = 1500
): Promise<ApiEnvelope<T> | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${INTERNAL_API_URL}${path}`, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new ApiError(res.status, "REQUEST_FAILED", "Could not load newsroom data");
    return (await res.json()) as ApiEnvelope<T>;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(503, "API_UNAVAILABLE", "Could not reach the newsroom API");
  } finally {
    clearTimeout(timer);
  }
}
