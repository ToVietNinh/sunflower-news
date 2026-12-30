"use client";

import { LANGUAGES } from "@/lib/i18n";
import { slugify } from "@/lib/slug";
import React, { useState } from "react";
import { Plus, Save, Trash2, X } from "lucide-react";
import type { Category } from "@/types/news";
import { useAdminStore } from "@/components/admin/AdminStoreProvider";
import { useAuth } from "@/components/providers/AuthProvider";

export default function AdminCategoriesPage() {
  const { categories, saveCategory, deleteCategory } = useAdminStore();
  const { user } = useAuth();
  const canDelete = user?.system_role !== "author";

  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState(categories.length + 1);
  const [language, setLanguage] = useState("en");
  const [isFiction, setIsFiction] = useState(true);
  const [showInNav, setShowInNav] = useState(true);
  const [showOnHome, setShowOnHome] = useState(true);

  const startEdit = (cat: Category) => {
    setEditingId(cat.id);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description);
    setSortOrder(cat.sort_order);
    setLanguage(cat.language);
    setIsFiction(cat.is_fiction);
    setShowInNav(cat.show_in_nav);
    setShowOnHome(cat.show_on_home);
  };

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
    setSortOrder(categories.length + 1);
    setLanguage("en");
    setIsFiction(true);
    setShowInNav(true);
    setShowOnHome(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    saveCategory({
      id: editingId ?? undefined,
      name: name.trim(),
      slug: slug.trim() || slugify(name),
      description: description.trim(),
      sort_order: Number(sortOrder) || 1,
      language,
      is_fiction: isFiction,
      show_in_nav: showInNav,
      show_on_home: showOnHome,
    });
    resetForm();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-black text-black sm:text-3xl">Categories</h1>
        <p className="mt-1 font-ui text-sm text-[#666666]">
          Organize editorial sections, navigation order, and homepage visibility.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Create / Edit Form */}
        <form
          onSubmit={handleSubmit}
          className="h-fit border border-[#e5e5e5] bg-white p-6 space-y-4 lg:col-span-4"
        >
          <div className="flex items-center justify-between border-b border-[#eaeaea] pb-3">
            <h2 className="font-display text-base font-black text-black">
              {editingId ? "Edit Category" : "Add New Category"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="cursor-pointer text-[#777777] hover:text-black"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div>
            <label className="mb-1 block font-ui text-xs font-bold uppercase tracking-wider text-black">
              Name *
            </label>
            <input
              required
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!editingId) setSlug(slugify(e.target.value));
              }}
              placeholder="e.g. Histoires en français"
              className="h-10 w-full border border-[#d8d8d8] px-3 font-ui text-sm outline-none focus:border-brand"
            />
          </div>

          <div>
            <label className="mb-1 block font-ui text-xs font-bold uppercase tracking-wider text-[#666666]">
              Slug
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(slugify(e.target.value))}
              placeholder="histoires-en-francais"
              className="h-10 w-full border border-[#d8d8d8] px-3 font-mono text-xs outline-none focus:border-brand"
            />
          </div>

          <div>
            <label className="mb-1 block font-ui text-xs font-bold uppercase tracking-wider text-[#666666]">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Shown at the top of the category archive page..."
              className="w-full border border-[#d8d8d8] p-3 font-ui text-xs outline-none focus:border-brand"
            />
          </div>

          <div>
            <label className="mb-1 block font-ui text-xs font-bold uppercase tracking-wider text-[#666666]">
              Sort Order
            </label>
            <input
              type="number"
              min={1}
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              className="h-10 w-24 border border-[#d8d8d8] px-3 font-ui text-sm outline-none focus:border-brand"
            />
          </div>

          <div>
            <label htmlFor="category-language" className="mb-1 block font-ui text-xs font-bold uppercase tracking-wider text-[#666666]">
              Language of the stories
            </label>
            <select
              id="category-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="h-10 w-full border border-[#d8d8d8] bg-white px-3 font-ui text-sm outline-none focus:border-brand"
            >
              {LANGUAGES.map(({ code, name }) => (
                <option key={code} value={code}>{name}</option>
              ))}
              {!LANGUAGES.some(({ code }) => code === language) && <option value={language}>{language}</option>}
            </select>
          </div>

          <div className="space-y-2 border-t border-[#eaeaea] pt-3">
            <label className="flex cursor-pointer items-center justify-between text-xs font-semibold">
              <span>Fiction (shows “This is a work of fiction”)</span>
              <input
                type="checkbox"
                checked={isFiction}
                onChange={(e) => setIsFiction(e.target.checked)}
                className="h-4 w-4 accent-brand"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between text-xs font-semibold">
              <span>Show in Top Navigation</span>
              <input
                type="checkbox"
                checked={showInNav}
                onChange={(e) => setShowInNav(e.target.checked)}
                className="h-4 w-4 accent-brand"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between text-xs font-semibold">
              <span>Show Section on Homepage</span>
              <input
                type="checkbox"
                checked={showOnHome}
                onChange={(e) => setShowOnHome(e.target.checked)}
                className="h-4 w-4 accent-brand"
              />
            </label>
          </div>

          <button
            type="submit"
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-night py-2.5 font-ui text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-brand"
          >
            {editingId ? <Save className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            <span>{editingId ? "Update Category" : "Create Category"}</span>
          </button>
        </form>

        {/* Categories Table */}
        <div className="border border-[#e5e5e5] bg-white lg:col-span-8">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#eaeaea] bg-[#fafafa] font-ui text-[11px] font-bold uppercase tracking-wider text-[#777777]">
                  <th className="px-5 py-3">Order</th>
                  <th className="px-4 py-3">Section</th>
                  <th className="px-4 py-3">Visibility</th>
                  <th className="px-4 py-3 text-right">Articles</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaeaea] text-sm">
                {[...categories]
                  .sort((a, b) => a.sort_order - b.sort_order)
                  .map((cat) => {
                    return (
                      <tr key={cat.id} className="hover:bg-[#fafafa]">
                        <td className="px-5 py-3.5 font-mono text-xs text-[#777777]">
                          #{cat.sort_order}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-display text-sm font-bold text-black">{cat.name}</p>
                          <p className="font-mono text-[11px] text-[#777777]">
                            {cat.language}{cat.is_fiction ? " · fiction" : ""} · /category/{cat.slug}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap gap-1.5">
                            {cat.show_in_nav && (
                              <span className="bg-[#f4f4f4] px-2 py-0.5 font-ui text-[10px] font-bold uppercase text-black">
                                Nav
                              </span>
                            )}
                            {cat.show_on_home && (
                              <span className="bg-brand/10 px-2 py-0.5 font-ui text-[10px] font-bold uppercase text-brand">
                                Home
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-ui text-xs font-bold text-black">
                          {cat.post_count}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => startEdit(cat)}
                              className="cursor-pointer font-ui text-xs font-bold text-black underline underline-offset-4 hover:text-brand"
                            >
                              Edit
                            </button>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => deleteCategory(cat.id)}
                                title="Delete category"
                                className="cursor-pointer text-[#888888] hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
