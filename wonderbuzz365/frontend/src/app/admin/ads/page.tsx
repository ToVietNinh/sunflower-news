"use client";

import React, { useMemo, useState } from "react";
import { Megaphone, Power, Save } from "lucide-react";
import { useAdminStore, type AdminAdSlot } from "@/components/admin/AdminStoreProvider";

const PAGE_FILTERS = ["All", "Homepage", "Article", "Category", "Global"] as const;

export default function AdminAdsPage() {
  const { adSlots, updateAdSlot } = useAdminStore();
  const [pageFilter, setPageFilter] = useState<(typeof PAGE_FILTERS)[number]>("All");
  const [draftCodes, setDraftCodes] = useState<Record<string, string>>({});

  const filtered = useMemo(
    () =>
      pageFilter === "All"
        ? adSlots
        : adSlots.filter((slot) => slot.page === pageFilter),
    [adSlots, pageFilter]
  );

  const enabledCount = adSlots.filter((s) => s.enabled).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-black text-black sm:text-3xl">
            Ad Slots Manager
          </h1>
          <p className="mt-1 font-ui text-sm text-[#666666]">
            Toggle ad placements on/off and configure Google AdSense, GAM, or custom sponsor HTML.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 border border-[#e5e5e5] bg-white px-4 py-2 font-ui text-xs font-bold">
          <Megaphone className="h-4 w-4 text-[#e4a41e]" />
          <span>
            {enabledCount} / {adSlots.length} Slots Active
          </span>
        </div>
      </div>

      {/* Page Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 border border-[#e5e5e5] bg-white p-3">
        {PAGE_FILTERS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPageFilter(p)}
            className={`cursor-pointer border px-3.5 py-1.5 font-ui text-xs font-bold uppercase tracking-wider ${
              pageFilter === p
                ? "border-black bg-black text-white"
                : "border-[#e2e2e2] bg-[#fafafa] text-[#555555] hover:border-black"
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Slots Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filtered.map((slot) => {
          const codeValue = draftCodes[slot.slotId] ?? slot.code;
          return (
            <div
              key={slot.slotId}
              className={`border bg-white p-5 transition-opacity ${
                slot.enabled ? "border-[#e5e5e5]" : "border-[#e5e5e5] opacity-65"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="bg-[#f4f4f4] px-2 py-0.5 font-ui text-[10px] font-bold uppercase tracking-wider text-[#504bdc]">
                      {slot.page}
                    </span>
                    <span className="font-mono text-[11px] text-[#777777]">
                      {slot.dimensions}
                    </span>
                  </div>
                  <h2 className="mt-1.5 font-display text-base font-black text-black">
                    {slot.name}
                  </h2>
                  <p className="font-mono text-[11px] text-[#888888]">slot: {slot.slotId}</p>
                </div>

                <button
                  type="button"
                  onClick={() => updateAdSlot(slot.slotId, { enabled: !slot.enabled })}
                  className={`inline-flex cursor-pointer items-center gap-1.5 border px-3 py-1.5 font-ui text-xs font-bold uppercase tracking-wider ${
                    slot.enabled
                      ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                      : "border-[#dddddd] bg-[#f4f4f4] text-[#666666]"
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                  <span>{slot.enabled ? "Active" : "Paused"}</span>
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#eaeaea] pt-4 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <label className="mb-1 block font-ui text-[11px] font-bold uppercase tracking-wider text-[#777777]">
                    Provider
                  </label>
                  <select
                    value={slot.provider}
                    onChange={(e) =>
                      updateAdSlot(slot.slotId, {
                        provider: e.target.value as AdminAdSlot["provider"],
                      })
                    }
                    className="h-9 w-full border border-[#d8d8d8] bg-white px-2.5 font-ui text-xs font-semibold outline-none focus:border-[#504bdc]"
                  >
                    <option value="Google AdSense">Google AdSense</option>
                    <option value="Google Ad Manager">Google Ad Manager</option>
                    <option value="Custom HTML">Custom HTML</option>
                  </select>
                </div>

                <div className="sm:col-span-7">
                  <label className="mb-1 block font-ui text-[11px] font-bold uppercase tracking-wider text-[#777777]">
                    Ad Embed HTML
                  </label>
                  <div className="flex gap-1.5">
                    <textarea
                      rows={3}
                      value={codeValue}
                      onChange={(e) =>
                        setDraftCodes((prev) => ({
                          ...prev,
                          [slot.slotId]: e.target.value,
                        }))
                      }
                      className="min-w-0 flex-1 border border-[#d8d8d8] p-2.5 font-mono text-xs outline-none focus:border-[#504bdc]"
                    />
                    <button
                      type="button"
                      onClick={() => updateAdSlot(slot.slotId, { code: codeValue })}
                      title="Save slot code"
                      className="inline-flex h-9 cursor-pointer items-center justify-center bg-black px-3 text-white hover:bg-[#504bdc]"
                    >
                      <Save className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-1.5 font-ui text-xs text-[#777777]">
                    Paste the complete HTML embed or sponsor banner. Empty or paused placements are hidden across the website.
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
