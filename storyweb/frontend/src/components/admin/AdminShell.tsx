"use client";

import { AdminNavigation } from "./AdminNavigation";
import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertCircle, Loader2, Lock } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { ApiError } from "@/lib/http";
import { useAdminStore } from "./AdminStoreProvider";
import { BrandLogo } from "@/components/shared/BrandLogo";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, loading: authLoading, isStaff, login, logout } = useAuth();
  const { dataReady, hydrated, refreshAll } = useAdminStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      if (err instanceof ApiError) {
        setLoginError(err.message);
      } else {
        setLoginError(
          "The server cannot be reached. Please try again in a moment."
        );
      }
    } finally {
      setLoggingIn(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f4f4] font-ui text-sm text-[#666666]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-brand" />
        Checking newsroom session...
      </div>
    );
  }

  if (!user || !isStaff) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f4f4] px-4 py-12">
        <div className="w-full max-w-md border border-[#e2e2e2] bg-white p-8 shadow-sm sm:p-10">
          <div className="flex items-center gap-2">
            <BrandLogo className="text-3xl" />
            <span className="bg-gold px-2 py-0.5 font-ui text-[10px] font-extrabold uppercase tracking-wider text-black">
              CMS
            </span>
          </div>

          <h1 className="mt-5 font-display text-2xl font-black text-black">
            Admin Console Sign In
          </h1>
          <p className="mt-1.5 font-ui text-xs leading-relaxed text-[#666666]">
            {user && !isStaff
              ? `Signed in as ${user.email} (reader). An admin, editor, or author account is required.`
              : "Sign in to manage stories, categories, ads and members."}
          </p>

          {loginError && (
            <div className="mt-4 flex items-start gap-2 border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <Link href="/forgot-password" className="mt-4 inline-block font-ui text-xs font-semibold text-brand hover:text-black">Forgot password?</Link>
          <form onSubmit={handleAdminSignIn} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block font-ui text-xs font-bold uppercase tracking-wider text-black">
                Staff Email
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 w-full border border-[#d8d8d8] px-3.5 font-ui text-sm outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="mb-1 block font-ui text-xs font-bold uppercase tracking-wider text-black">
                Password
              </label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 w-full border border-[#d8d8d8] px-3.5 font-ui text-sm outline-none focus:border-brand"
              />
            </div>
            <button
              type="submit"
              disabled={loggingIn}
              className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-night font-ui text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-brand disabled:opacity-60"
            >
              {loggingIn ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Lock className="h-3.5 w-3.5" />
              )}
              <span>{loggingIn ? "Signing In..." : "Enter Admin CMS"}</span>
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between border-t border-[#eaeaea] pt-4 font-ui text-xs">
            <Link href="/" className="font-semibold text-[#666666] hover:text-black">
              ← Back to Live Site
            </Link>
            {user && (
              <button
                type="button"
                onClick={() => void logout()}
                className="cursor-pointer font-bold text-red-600 hover:text-black"
              >
                Sign Out
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const viewOnly = pathname === "/admin/users" && user.system_role === "editor";

  return (
    <div className="min-h-screen bg-[#f8f7f6] text-black">
      <AdminNavigation key={pathname} pathname={pathname} user={user} />
      <main className="mx-auto max-w-[1480px] p-4 sm:p-6 lg:p-8">
        {viewOnly && (
          <p className="mb-6 border border-[#e5e5e5] bg-white px-4 py-3 font-ui text-sm text-[#666666]">
            <strong className="text-black">View only.</strong> Your role can read this page and edit your own profile, but not change other members.
          </p>
        )}
        {!hydrated ? (
          <p role="status" className="text-sm">Loading newsroom data…</p>
        ) : !dataReady ? (
          <div role="alert" className="space-y-3 text-sm">
            <p>Could not load newsroom data.</p>
            <button type="button" className="underline" onClick={() => void refreshAll()}>Try again</button>
          </div>
        ) : children}
      </main>
    </div>
  );
}
