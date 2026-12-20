import type { Author } from "@/types/news";

export function hasNamedByline(author: Author): boolean {
  return author.system_role === "author" || author.system_role === "editor";
}

export function getArticleAuthorName(author: Author): string {
  return hasNamedByline(author) ? author.name : "WonderBuzz365";
}
