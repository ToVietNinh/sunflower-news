const LETTERS: Record<string, string> = {
  ä: "ae", ö: "oe", ü: "ue", ß: "ss", æ: "ae", œ: "oe", ø: "o", å: "a", đ: "d", ł: "l", "'": "", "’": "", "‘": "",
};

/** Suggests a web address. The server applies the same rules (internal/util/slug.go) and has the last word. */
export function slugify(input: string): string {
  const text = input
    .normalize("NFC")
    .toLowerCase()
    .replace(/[äöüßæœøåđł'’‘]/g, (letter) => LETTERS[letter])
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .replace(/[^\p{L}\p{Nd}\p{M}]+/gu, "-")
    .replace(/^-+/, "");
  let slug = "";
  for (const letter of Array.from(text).slice(0, 179)) {
    // Chinese and Japanese characters take nine characters each in a shared link.
    if (encodeURIComponent(slug + letter).length > 300) break;
    slug += letter;
  }
  return slug.replace(/-+$/, "");
}

/** Next.js hands over addresses in Chinese or Japanese still percent-encoded. */
export function decodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}
