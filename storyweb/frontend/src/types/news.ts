export interface Author {
  id: number;
  name: string;
  slug: string;
  role: string;
  system_role?: "admin" | "editor" | "author" | "reader";
  avatar_url: string;
  bio: string;
  twitter?: string;
  linkedin?: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  post_count: number;
  sort_order: number;
  show_in_nav: boolean;
  /** Language of its stories, such as en, de or zh-Hant. */
  language: string;
  is_fiction: boolean;
  show_on_home: boolean;
}

export interface Tag {
  id: number;
  name: string;
  slug: string;
}

export type ArticleFormat = "article" | "video";

export interface Article {
  seoTitle?: string;
  modified_at?: string;
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content_html: string;
  featured_image: string;
  image_caption: string;
  format: ArticleFormat;
  video_duration?: string;
  video_url?: string;
  previous_part_id?: number | null;
  is_featured: boolean;
  is_recommended: boolean;
  is_exclusive: boolean;
  view_count: number;
  favorite_count?: number;
  reading_time_min: number;
  published_at: string;
  author: Author;
  category: Category;
  tags: Tag[];
}

export interface StaticPage {
  slug: string;
  title: string;
  subtitle: string;
  updated_at: string;
  content_html: string;
}

export interface AdPlacement {
  slotId: string;
  page: string;
  provider: string;
  enabled: boolean;
  code: string;
}

export interface HomePageData {
  hero_featured: Article | null;
  recommended: Article[];
  latest: Article[];
  sections: HomeCategorySection[];
}

export interface HomeCategorySection {
  category: Category;
  articles: Article[];
}

export interface CategoryPageData {
  category: Category;
  sibling_categories: Category[];
  featured: Article[];
  articles: Article[];
  total: number;
}

export interface ArticleDetailData {
  article: Article;
  related: Article[];
  trending: Article[];
  /** Missing for a story that is not told in parts. */
  parts: StoryParts | null;
}

export interface StoryParts {
  number: number;
  previous: Article | null;
  next: Article | null;
}

export interface TopAuthorStats {
  author: Author;
  rank: number;
  total_favorites: number;
  total_views: number;
  article_count: number;
  top_article: Article;
  top_articles: Article[];
  article_ids: number[];
  beats: string[];
}

export type NavigationArticle = Pick<Article, "id" | "title" | "slug" | "excerpt" | "featured_image" | "published_at"> & {
  author: Pick<Author, "name">;
  category: Pick<Category, "name" | "slug" | "language">;
};
