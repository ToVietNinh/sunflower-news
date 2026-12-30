import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface SectionHeaderProps {
  title: string;
  href?: string;
  linkLabel?: string;
  dark?: boolean;
  subtitle?: string;
}

export function SectionHeader({
  title,
  href,
  linkLabel = "View more",
  dark = false,
  subtitle,
}: SectionHeaderProps) {
  return (
    <div className="mb-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-3.5">
        <div>
          <h2
            className={`font-display text-2xl font-black tracking-tight sm:text-3xl ${
              dark ? "text-white" : "text-black"
            }`}
          >
            {title}
          </h2>
          {subtitle && (
            <p className={`mt-1 font-ui text-sm ${dark ? "text-white/65" : "text-[#777777]"}`}>
              {subtitle}
            </p>
          )}
        </div>

        {href && (
          <Link
            href={href}
            className={`group inline-flex items-center gap-1.5 font-ui text-xs font-bold uppercase tracking-widest transition-colors ${
              dark
                ? "text-[#e4a41e] hover:text-white"
                : "text-black hover:text-[#504bdc]"
            }`}
          >
            <span>{linkLabel}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        )}
      </div>
      <div className={dark ? "section-divider-dark" : "section-divider-accent"} />
    </div>
  );
}
