"use client";

import { useState } from "react";
import { useAdminStore, type AdminUser } from "@/components/admin/AdminStoreProvider";
import { AuthorAvatar } from "@/components/shared/AuthorAvatar";

const PHOTO_SIZE = 400;

// Profile photos are shown small, so crop to a square and shrink before uploading.
async function preparePhoto(file: File): Promise<File> {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = PHOTO_SIZE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE);
  context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE);
  image.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
  if (!blob) throw new Error("Could not convert the photo");
  return new File([blob], "profile.jpg", { type: "image/jpeg" });
}

export function MemberProfileForm({ member, onClose }: { member: AdminUser; onClose: () => void }) {
  const { updateUserProfile, uploadMedia, notify } = useAdminStore();
  const [name, setName] = useState(member.name);
  const [bio, setBio] = useState(member.bio);
  const [avatarURL, setAvatarURL] = useState(member.avatar_url);
  const [busy, setBusy] = useState<"photo" | "saving" | null>(null);

  const choosePhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    setBusy("photo");
    try {
      const uploaded = await uploadMedia(await preparePhoto(file));
      if (uploaded) setAvatarURL(uploaded);
    } catch {
      notify("Could not read this photo. Choose a JPG, PNG or WebP image.", true);
    } finally {
      input.value = "";
      setBusy(null);
    }
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !name.trim()) return;
    setBusy("saving");
    const saved = await updateUserProfile(member.id, { name: name.trim(), bio: bio.trim(), avatar_url: avatarURL });
    if (saved) onClose();
    else setBusy(null);
  };

  const label = "block font-ui text-xs font-bold uppercase tracking-wider text-black";
  const field = "mt-1.5 w-full border border-[#d8d8d8] bg-white px-3 font-ui text-sm font-normal normal-case tracking-normal outline-none focus:border-[#504bdc]";

  return (
    <form onSubmit={save} aria-label={`Edit profile of ${member.name}`} className="space-y-4 border-t border-[#eaeaea] bg-[#fafafa] p-5">
      <div className="flex flex-wrap items-center gap-4">
        <AuthorAvatar src={avatarURL} name={name.trim() || member.name} sizes="80px" className="h-20 w-20 text-3xl" />
        <div className="space-y-2">
          <label className={label}>
            Photo
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy !== null} onChange={choosePhoto} className="mt-1.5 block max-w-full text-xs font-normal normal-case tracking-normal" />
          </label>
          {busy === "photo" && <p role="status" className="font-ui text-xs text-[#666666]">Uploading photo…</p>}
          {avatarURL && busy !== "photo" && (
            <button type="button" disabled={busy !== null} onClick={() => setAvatarURL("")} className="cursor-pointer font-ui text-xs font-bold underline underline-offset-4 hover:text-red-600">
              Remove photo
            </button>
          )}
        </div>
      </div>
      <label className={label}>
        Full Name *
        <input required maxLength={150} value={name} onChange={(e) => setName(e.target.value)} className={`${field} h-10`} />
      </label>
      <label className={label}>
        Short Bio
        <textarea rows={3} maxLength={500} value={bio} onChange={(e) => setBio(e.target.value)} className={`${field} py-2`} />
      </label>
      <div className="flex items-center gap-4">
        <button type="submit" disabled={busy !== null} className="cursor-pointer bg-black px-5 py-2.5 font-ui text-xs font-bold uppercase tracking-widest text-white hover:bg-[#504bdc] disabled:cursor-not-allowed disabled:opacity-60">
          {busy === "saving" ? "Saving…" : "Save Profile"}
        </button>
        <button type="button" disabled={busy === "saving"} onClick={onClose} className="cursor-pointer font-ui text-xs font-bold hover:text-[#504bdc]">
          Cancel
        </button>
      </div>
    </form>
  );
}
