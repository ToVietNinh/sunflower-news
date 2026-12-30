"use client";

import { SITE } from "@/lib/site";
import React, { useMemo, useState } from "react";
import { Download, Plus, Search, Trash2 } from "lucide-react";
import { useAdminStore } from "@/components/admin/AdminStoreProvider";
import { formatPublishDate } from "@/lib/api";

export default function AdminSubscribersPage() {
  const { subscribers, addSubscriber, toggleSubscriberStatus, deleteSubscriber } =
    useAdminStore();
  const [query, setQuery] = useState("");
  const [newEmail, setNewEmail] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return subscribers;
    return subscribers.filter(
      (s) => s.email.toLowerCase().includes(q) || s.source.toLowerCase().includes(q)
    );
  }, [subscribers, query]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim() || !newEmail.includes("@")) return;
    addSubscriber(newEmail.trim());
    setNewEmail("");
  };

  const exportCsv = () => {
    const rows = [
      ["ID", "Email", "Status", "Source", "Subscribed At"],
      ...subscribers.map((s) => [
        String(s.id),
        s.email,
        s.status,
        s.source,
        s.subscribed_at,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${SITE.name.toLowerCase().replace(/\W+/g, "-")}-subscribers.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-black text-black sm:text-3xl">
            Newsletter Subscribers
          </h1>
          <p className="mt-1 font-ui text-sm text-[#666666]">
            Manage your reader mailing list and export active contacts for email campaigns.
          </p>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex cursor-pointer items-center gap-2 bg-night px-5 py-2.5 font-ui text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-brand"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Add + Search Bar */}
      <div className="grid grid-cols-1 gap-4 border border-[#e5e5e5] bg-white p-4 md:grid-cols-2">
        <form onSubmit={handleAdd} className="flex gap-2">
          <input
            type="email"
            required
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="Add subscriber email..."
            className="h-10 flex-1 border border-[#d8d8d8] px-3 font-ui text-sm outline-none focus:border-brand"
          />
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center gap-1.5 bg-brand px-4 font-ui text-xs font-bold uppercase tracking-wider text-white hover:bg-night"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </form>

        <div className="flex items-center border border-[#d8d8d8] px-3">
          <Search className="h-4 w-4 text-[#888888]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by email or signup source..."
            className="h-10 flex-1 bg-transparent pl-2 font-ui text-sm outline-none"
          />
        </div>
      </div>

      {/* Subscribers Table */}
      <div className="border border-[#e5e5e5] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#eaeaea] bg-[#fafafa] font-ui text-[11px] font-bold uppercase tracking-wider text-[#777777]">
                <th className="px-5 py-3">Email Address</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eaeaea] text-sm">
              {filtered.map((sub) => (
                <tr key={sub.id} className="hover:bg-[#fafafa]">
                  <td className="px-5 py-3.5 font-ui font-semibold text-black">{sub.email}</td>
                  <td className="px-4 py-3.5 font-ui text-xs text-[#666666]">{sub.source}</td>
                  <td className="px-4 py-3.5 font-ui text-xs text-[#777777]">
                    {formatPublishDate(sub.subscribed_at)}
                  </td>
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => toggleSubscriberStatus(sub.id)}
                      className={`cursor-pointer border px-2.5 py-0.5 font-ui text-[11px] font-bold uppercase tracking-wider ${
                        sub.status === "active"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-[#dddddd] bg-[#f4f4f4] text-[#777777]"
                      }`}
                    >
                      {sub.status}
                    </button>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => deleteSubscriber(sub.id)}
                      className="cursor-pointer text-[#888888] hover:text-red-600"
                      title="Remove subscriber"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
