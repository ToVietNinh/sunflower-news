"use client";

import React, { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { ApiError, clientApiFetch } from "@/lib/http";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setError("");
    setSubmitting(true);
    try {
      await clientApiFetch("/api/v1/contact", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      setSent(true);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Could not send message right now. Please ensure the backend API is running.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="flex items-start gap-3 border border-[#504bdc]/30 bg-white p-5">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#504bdc]" />
        <div>
          <p className="font-display text-base font-bold text-black">Message received!</p>
          <p className="mt-1 font-ui text-sm text-[#555555]">
            Thank you, {name}. Our editorial team will reply to <strong>{email}</strong> shortly.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p className="border border-red-200 bg-red-50 px-3.5 py-2.5 font-ui text-xs font-semibold text-red-700">
          {error}
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-black">
            Your Name *
          </label>
          <input
            required
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Rivera"
            className="h-11 w-full border border-[#d8d8d8] bg-white px-3.5 font-ui text-sm outline-none focus:border-[#504bdc]"
          />
        </div>
        <div>
          <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-black">
            Email Address *
          </label>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@example.com"
            className="h-11 w-full border border-[#d8d8d8] bg-white px-3.5 font-ui text-sm outline-none focus:border-[#504bdc]"
          />
        </div>
      </div>
      <div>
        <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-black">
          Subject
        </label>
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="News tip, correction, or inquiry"
          className="h-11 w-full border border-[#d8d8d8] bg-white px-3.5 font-ui text-sm outline-none focus:border-[#504bdc]"
        />
      </div>
      <div>
        <label className="mb-1.5 block font-ui text-xs font-bold uppercase tracking-wider text-black">
          Message *
        </label>
        <textarea
          required
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write your note to the Sunflower News desk..."
          className="w-full border border-[#d8d8d8] bg-white p-3.5 font-ui text-sm outline-none focus:border-[#504bdc]"
        />
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="inline-flex cursor-pointer items-center gap-2 bg-black px-6 py-3 font-ui text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#504bdc] disabled:opacity-60"
      >
        {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
        <span>{submitting ? "Sending..." : "Send Message"}</span>
      </button>
    </form>
  );
}
