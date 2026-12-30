import { ArticleListSkeleton } from "@/components/shared/PageLoading";

export default function Loading() {
  return (
    <div data-page-loading className="container-editorial py-12">
      <ArticleListSkeleton />
    </div>
  );
}
