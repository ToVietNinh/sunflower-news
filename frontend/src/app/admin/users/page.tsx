"use client";

import React, { useState } from "react";
import { Pencil, Plus, Shield, Trash2 } from "lucide-react";
import { useAdminStore, type AdminUser } from "@/components/admin/AdminStoreProvider";
import { MemberProfileForm } from "@/components/admin/MemberProfileForm";
import { ChangeHistory } from "@/components/admin/ChangeHistory";
import { useAuth } from "@/components/providers/AuthProvider";
import { getAuthorRoleLabel } from "@/lib/article-author";
import { AuthorAvatar } from "@/components/shared/AuthorAvatar";

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-");
}

export default function AdminUsersPage() {
  const { user } = useAuth();
  const { users, saveUser, updateUserRole, deleteUser } = useAdminStore();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [systemRole, setSystemRole] = useState<AdminUser["system_role"]>("author");
  const [bio, setBio] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [updatingRole, setUpdatingRole] = useState<number | null>(null);

  if (!user) return null;
  const isAdmin = user.system_role === "admin";
  const canAdd = isAdmin || user.system_role === "author";

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || submitting) return;
    setSubmitting(true);
    try {
      const ok = await saveUser({
        name: name.trim(),
        slug: slugify(name),
        email: email.trim().toLowerCase(),
        password,
        role: getAuthorRoleLabel({ system_role: systemRole }),
        system_role: systemRole,
        status: "active",
        avatar_url: "",
        bio: bio.trim() || "Writer at WonderBuzz365.",
      });
      if (ok) {
        setName("");
        setEmail("");
        setPassword("");
        setBio("");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-black text-black sm:text-3xl">
          Team &amp; Roles
        </h1>
        <p className="mt-1 font-ui text-sm text-[#666666]">
          Manage newsroom journalists, editors, and administrative permissions.
        </p>
        <p className="mt-1 font-ui text-xs text-[#666666]">
          Authors have the same access as admins, except that they cannot change other people’s articles, change the date of a published article, delete categories, or change or remove other team members. They can add authors and readers. Everyone can edit their own name, photo and bio.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {canAdd && (
          <form
            onSubmit={handleAdd}
            className="h-fit space-y-4 border border-[#e5e5e5] bg-white p-6 lg:col-span-4"
          >
            <h2 className="border-b border-[#eaeaea] pb-3 font-display text-base font-black text-black">
              Add Team Member
            </h2>

            <div>
              <label className="mb-1 block font-ui text-xs font-bold uppercase tracking-wider text-black">
                Full Name *
              </label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Alvarez"
                className="h-10 w-full border border-[#d8d8d8] px-3 font-ui text-sm outline-none focus:border-[#504bdc]"
              />
            </div>

            <div>
              <label className="mb-1 block font-ui text-xs font-bold uppercase tracking-wider text-black">
                Email *
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jordan@sunflowernews.com"
                className="h-10 w-full border border-[#d8d8d8] px-3 font-ui text-sm outline-none focus:border-[#504bdc]"
              />
            </div>

            <label className="block font-ui text-xs font-bold uppercase tracking-wider text-black">
              Account password
              <input
                required
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 h-10 w-full border border-[#d8d8d8] px-3 text-sm normal-case"
              />
            </label>

            <div>
              <label className="mb-1 block font-ui text-xs font-bold uppercase tracking-wider text-[#666666]">
                System Role
              </label>
              <select
                value={systemRole}
                onChange={(e) => setSystemRole(e.target.value as AdminUser["system_role"])}
                className="h-10 w-full border border-[#d8d8d8] bg-white px-2.5 font-ui text-xs font-bold uppercase outline-none focus:border-[#504bdc]"
              >
                {isAdmin && <option value="admin">Admin</option>}
                {isAdmin && <option value="editor">Editor</option>}
                <option value="author">Author</option>
                <option value="reader">Reader</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-ui text-xs font-bold uppercase tracking-wider text-[#666666]">
                Short Bio
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Displayed in the Author Bio Box under published stories..."
                className="w-full border border-[#d8d8d8] p-3 font-ui text-xs outline-none focus:border-[#504bdc]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-black py-2.5 font-ui text-xs font-bold uppercase tracking-widest text-white hover:bg-[#504bdc] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{submitting ? "Adding..." : "Add Member"}</span>
            </button>
          </form>
        )}

        <div className={`border border-[#e5e5e5] bg-white ${canAdd ? "lg:col-span-8" : "lg:col-span-12"}`}>
          <div className="divide-y divide-[#eaeaea]">
            {users.map((u) => {
              const storyCount = u.post_count ?? 0;
              return (
                <div key={u.id}>
                  <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-4">
                      <AuthorAvatar src={u.avatar_url} name={u.name} sizes="48px" className="h-12 w-12 text-lg" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base font-bold text-black">{u.name}</h3>
                          <span className="inline-flex items-center gap-1 bg-[#f4f4f4] px-2 py-0.5 font-ui text-[10px] font-bold uppercase tracking-wider text-[#504bdc]">
                            <Shield className="h-3 w-3" /> {u.system_role}
                          </span>
                        </div>
                        <p className="font-ui text-xs text-[#666666]">
                          {u.email}
                        </p>
                        <p className="mt-1 font-ui text-xs text-[#888888] line-clamp-1">{u.bio}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="font-ui text-xs font-bold text-black">
                        {storyCount} {storyCount === 1 ? "story" : "stories"}
                      </span>
                      {u.id === user.id ? (
                        <span className="font-ui text-xs text-muted">Your account</span>
                      ) : isAdmin && (
                        <select
                          aria-label={`Role for ${u.name}`}
                          value={u.system_role}
                          disabled={updatingRole !== null}
                          onChange={async (e) => {
                            setUpdatingRole(u.id);
                            try {
                              await updateUserRole(u.id, e.target.value as AdminUser["system_role"]);
                            } finally {
                              setUpdatingRole(null);
                            }
                          }}
                          className="h-8 cursor-pointer border border-[#dddddd] bg-white px-2 font-ui text-xs font-bold uppercase disabled:opacity-60"
                        >
                          <option value="admin">Admin</option>
                          <option value="editor">Editor</option>
                          <option value="author">Author</option>
                          <option value="reader">Reader</option>
                        </select>
                      )}
                      {(isAdmin || u.id === user.id) && (
                        <button
                          type="button"
                          onClick={() => setEditingId(editingId === u.id ? null : u.id)}
                          aria-expanded={editingId === u.id}
                          aria-label={`Edit profile of ${u.name}`}
                          title="Edit name, photo and bio"
                          className="cursor-pointer text-[#888888] hover:text-[#504bdc]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}
                      {isAdmin && u.id !== user.id && (
                        <button
                          type="button"
                          onClick={() => deleteUser(u.id)}
                          className="cursor-pointer text-[#888888] hover:text-red-600"
                          title="Remove user"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  {editingId === u.id && <MemberProfileForm member={u} onClose={() => setEditingId(null)} />}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <ChangeHistory version={users.map((member) => [member.id, member.system_role, member.name, member.avatar_url, member.bio].join(":")).join()} />
    </div>
  );
}
