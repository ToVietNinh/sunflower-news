import type { Author } from "@/types/news";

export function getArticleAuthorName(author: Author): string {
  return author.system_role === "admin" ? "WonderBuzz365" : author.name;
}
