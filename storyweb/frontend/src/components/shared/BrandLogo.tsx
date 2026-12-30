import { SITE } from "@/lib/site";

// An open book and the site name, drawn as text so that a new name needs no new image.
export function BrandLogo({ onDark = false, className = "text-2xl" }: { onDark?: boolean; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-[0.4em] font-display font-bold leading-none tracking-tight ${
        onDark ? "text-white" : "text-night"
      } ${className}`}
    >
      <svg viewBox="0 0 32 26" aria-hidden="true" className="h-[0.95em] w-auto shrink-0">
        <path d="M16 5C12.5 1.8 7 1 1 1.6v19.8c6-.6 11.5.2 15 3.4V5Z" className="fill-gold" />
        <path d="M16 5c3.5-3.2 9-4 15-3.4v19.8c-6-.6-11.5.2-15 3.4V5Z" className="fill-brand" />
      </svg>
      {SITE.name}
    </span>
  );
}
