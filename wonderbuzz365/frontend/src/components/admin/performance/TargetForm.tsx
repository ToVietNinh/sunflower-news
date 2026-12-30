"use client";

import { useState } from "react";
import type { AuthorPerformance } from "./types";
import { monthLabel } from "./types";

const fieldClass = "mt-1.5 h-10 w-full border border-[#d8d8d8] bg-white px-3 font-ui text-sm font-normal outline-none focus:border-[#504bdc]";

export interface TargetInput {
  user_ids: number[];
  article_target: number;
  view_target: number;
}

export function TargetForm({ author, members, month, onSave, onClose }: {
  /** Leave out to set the same targets for the whole team. */
  author?: AuthorPerformance;
  members: AuthorPerformance[];
  month: string;
  onSave: (input: TargetInput) => Promise<void>;
  onClose: () => void;
}) {
  const [articles, setArticles] = useState(author ? String(author.article_target) : "");
  const [views, setViews] = useState(author ? String(author.view_target) : "");
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onSave({
        user_ids: author ? [author.id] : members.map((member) => member.id),
        article_target: Number(articles),
        view_target: Number(views),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} aria-labelledby="target-form-title" className="border-b border-[#eaeaea] bg-[#fafafa] p-5">
      <h3 id="target-form-title" className="font-display text-sm font-black text-black">
        Monthly targets for {author ? author.name : `all ${members.length} team members`}
      </h3>
      <p className="mt-1 font-ui text-xs text-[#666666]">
        Applies from {monthLabel(month)} until you set new targets for a later month. Enter 0 for no target.
        {!author && " This replaces individual targets set for this month."}
      </p>
      <div className="mt-4 grid items-end gap-4 sm:grid-cols-[10rem_10rem_auto]">
        <label className="font-ui text-xs font-bold text-black">
          Articles published
          <input autoFocus required type="number" min={0} max={10000} step={1} inputMode="numeric" value={articles} onChange={(event) => setArticles(event.target.value)} className={fieldClass} />
        </label>
        <label className="font-ui text-xs font-bold text-black">
          Article views
          <input required type="number" min={0} max={1000000000} step={1} inputMode="numeric" value={views} onChange={(event) => setViews(event.target.value)} className={fieldClass} />
        </label>
        <div className="flex items-center gap-4 font-ui text-xs font-bold">
          <button type="submit" disabled={saving} className="h-10 cursor-pointer bg-[#504bdc] px-5 text-white hover:bg-black disabled:opacity-60">
            {saving ? "Saving…" : "Save targets"}
          </button>
          <button type="button" disabled={saving} onClick={onClose} className="cursor-pointer hover:underline">Cancel</button>
        </div>
      </div>
    </form>
  );
}
