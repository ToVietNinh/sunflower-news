import type { ReactNode } from "react";

function Skeleton({ className }: { className: string }) {
  return <div className={`loading-skeleton ${className}`} />;
}

function StorySkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? "flex gap-4 border-b border-hairline py-5" : "space-y-4"}>
      <Skeleton className={compact ? "h-24 w-28 shrink-0" : "aspect-[16/10] w-full"} />
      <div className="w-full space-y-3">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-3 w-28" />
      </div>
    </div>
  );
}

function LoadingFrame({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div data-page-loading role="status" aria-live="polite" className="min-h-[60vh]">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">
        <div className="page-loading-bar" />
        {children}
      </div>
    </div>
  );
}

export function ArticleListSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Searching archive…</span>
      <div aria-hidden="true" className="space-y-6">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="flex flex-col gap-5 border-b border-hairline pb-6 sm:flex-row sm:gap-6">
            <Skeleton className="aspect-[16/10] w-full shrink-0 sm:w-56" />
            <div className="w-full space-y-4 py-1">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PageLoading({ variant = "home" }: { variant?: "home" | "article" | "listing" }) {
  if (variant === "article") {
    return (
      <LoadingFrame label="Loading article…">
        <section className="border-b border-hairline bg-[#fafafa] py-8 lg:py-12">
          <div className="container-editorial">
            <Skeleton className="mb-6 h-3 w-44" />
            <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
              <div className="space-y-5">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-5/6" />
                <Skeleton className="h-10 w-2/3" />
                <div className="space-y-3 py-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                </div>
                <div className="flex items-center gap-3 border-t border-hairline pt-5">
                  <Skeleton className="h-11 w-11 rounded-full" />
                  <Skeleton className="h-4 w-40" />
                </div>
              </div>
              <Skeleton className="aspect-[16/10] w-full" />
            </div>
          </div>
        </section>
        <div className="container-editorial py-12">
          <div className="max-w-3xl space-y-4">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className={`h-4 ${index === 5 ? "w-2/3" : "w-full"}`} />
            ))}
          </div>
        </div>
      </LoadingFrame>
    );
  }

  return (
    <LoadingFrame label={variant === "home" ? "Loading stories…" : "Loading section…"}>
      {variant === "listing" && (
        <section className="border-b border-hairline bg-[#fafafa] py-10 lg:py-12">
          <div className="container-editorial space-y-5">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-10 w-64 max-w-full" />
            <Skeleton className="h-4 w-full max-w-xl" />
          </div>
        </section>
      )}
      <div className="container-editorial py-8 lg:py-12">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7"><StorySkeleton /></div>
          <div className="lg:col-span-5 lg:border-l lg:border-hairline lg:pl-10">
            <Skeleton className="mb-4 h-5 w-40" />
            {Array.from({ length: 3 }, (_, index) => <StorySkeleton key={index} compact />)}
          </div>
        </div>
      </div>
    </LoadingFrame>
  );
}
