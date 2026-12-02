"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { ApiError } from "@/lib/http";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 8) {
      setError("Please fill all fields (password must be at least 8 characters).");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password);
      router.push("/");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Cannot reach Sunflower Go API (http://localhost:8080). Ensure backend is running.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#fafafa] py-16 lg:py-24">
      <div className="container-editorial max-w-md">
        <div className="border border-[#eaeaea] bg-white p-8 shadow-xs sm:p-10">
          <span className="font-ui text-xs font-bold uppercase tracking-widest text-[#504bdc]">
            Join Sunflower News
          </span>
          <h1 className="mt-2 font-display text-3xl font-black text-black">Create Account</h1>
          <p className="mt-2 font-ui text-sm text-[#666666]">
            Bookmark stories, sync your reading list across devices, and join our community.
          </p>

          {error && (
            <div className="mt-5 flex items-start gap-2.5 border border-red-200 bg-red-50 p-3.5 text-xs font-semibold text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-black">
                Full Name
              </label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Taylor"
                className="h-11 w-full border border-[#d8d8d8] px-3.5 font-ui text-sm outline-none focus:border-[#504bdc]"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-black">
                Email Address
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="reader@sunflowernews.com"
                className="h-11 w-full border border-[#d8d8d8] px-3.5 font-ui text-sm outline-none focus:border-[#504bdc]"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-black">
                Password
              </label>
              <input
                required
                minLength={8}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="h-11 w-full border border-[#d8d8d8] px-3.5 font-ui text-sm outline-none focus:border-[#504bdc]"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex h-12 w-full cursor-pointer items-center justify-center gap-2 bg-[#504bdc] font-ui text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-black disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{submitting ? "Creating Account..." : "Create Free Account"}</span>
            </button>
          </form>

          <p className="mt-6 border-t border-[#eaeaea] pt-5 text-center font-ui text-xs text-[#666666]">
            Already have an account?{" "}
            <Link href="/login" className="font-bold text-[#504bdc] hover:text-black">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
