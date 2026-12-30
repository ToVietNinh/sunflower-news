import { SITE } from "@/lib/site";
import type { Author } from "@/types/news";

export function hasNamedByline(author: Author): boolean {
  return author.system_role === "author" || author.system_role === "editor";
}

export function getArticleAuthorName(author: Author): string {
  return hasNamedByline(author) ? author.name : SITE.name;
}

const ROLE_LABELS: Record<string, string> = {
  admin: "Admin",
  editor: "Editor",
  author: "Author",
  reader: "Reader",
};

// The account's role in Team & Roles, not the free-text job title in author.role.
export function getAuthorRoleLabel(author: Pick<Author, "system_role">): string {
  return ROLE_LABELS[author.system_role ?? ""] ?? "";
}
