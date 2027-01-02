import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { archivePath } from "@/lib/archive";

export function ArchivePagination({ base, page, pages }: { base: string; page: number; pages: number }) {
  if (pages <= 1) return null;

  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const numbers = Array.from({ length: Math.min(5, pages) }, (_, i) => start + i);
  const button = "inline-flex min-h-10 min-w-10 items-center justify-center border border-[#ddd] hover:border-[#504bdc] hover:text-[#504bdc]";

  return (
    <nav aria-label="Story pages" className="mt-12 flex flex-wrap items-center justify-center gap-1 border-t border-[#eaeaea] pt-7 font-ui text-sm font-bold sm:gap-2">
      {page > 1 && (
        <Link href={archivePath(base, page - 1)} rel="prev" aria-label="Previous page" className={button}>
          <ChevronLeft size={18} />
        </Link>
      )}
      {numbers.map((n) => n === page ? (
        <span key={n} aria-current="page" className="inline-flex h-10 min-w-10 items-center justify-center bg-black px-2 text-white">{n}</span>
      ) : (
        <Link key={n} href={archivePath(base, n)} aria-label={`Page ${n}`} className={button}>{n}</Link>
      ))}
      {page < pages && (
        <Link href={archivePath(base, page + 1)} rel="next" aria-label="Next page" className={button}>
          <ChevronRight size={18} />
        </Link>
      )}
    </nav>
  );
}
