"use client";

import { SITE } from "@/lib/site";
import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { ApiError, clientApiFetch } from "@/lib/http";

interface NewsletterFormProps {
  compact?: boolean;
  dark?: boolean;
  source?: string;
}

export function NewsletterForm({
  compact = false,
  dark = false,
  source = "Website Form",
}: NewsletterFormProps) {
  const [email, setEmail] = useState("");
  const [agreed, setAgreed] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!agreed) {
      setError("Please accept our Privacy Policy to subscribe.");
      return;
    }
    setSubmitting(true);
    try {
      await clientApiFetch("/api/v1/newsletter/subscribe", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), source }),
      });
      setSubmitted(true);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Could not connect to server. Please try again shortly.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div
        className={`flex items-start gap-3 border p-4 ${
          dark
            ? "border-white/20 bg-white/10 text-white"
            : "border-brand/30 bg-white text-black"
        }`}
      >
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
        <div>
          <p className="font-display text-sm font-bold">You&apos;re on the list!</p>
          <p className={`mt-0.5 text-xs ${dark ? "text-white/75" : "text-[#555555]"}`}>
            We&apos;ve added <strong>{email}</strong> to the {SITE.name} newsletter.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="w-full" noValidate>
      <div className={`flex ${compact ? "flex-col gap-2.5" : "flex-col gap-2.5 sm:flex-row"}`}>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email address"
          aria-label="Your email address"
          className={`h-12 flex-1 border px-4 font-ui text-sm outline-none transition-colors ${
            dark
              ? "border-white/20 bg-white/10 text-white placeholder:text-white/60 focus:border-gold"
              : "border-[#d8d8d8] bg-white text-black placeholder:text-[#888888] focus:border-brand"
          }`}
        />
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 bg-night px-6 font-ui text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-brand disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <>
              <span>Subscribe</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </div>

      <label
        className={`mt-3 flex cursor-pointer items-start gap-2 text-xs ${
          dark ? "text-white/75" : "text-[#555555]"
        }`}
      >
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-0.5 h-3.5 w-3.5 accent-brand"
        />
        <span>
          I&apos;ve read and accept the{" "}
          <Link
            href="/p/privacy-policy"
            className={`underline hover:text-brand ${dark ? "text-white" : "text-black"}`}
          >
            Privacy Policy
          </Link>
          .
        </span>
      </label>

      {error && <p className="mt-2 font-ui text-xs font-medium text-red-600">{error}</p>}
    </form>
  );
}
