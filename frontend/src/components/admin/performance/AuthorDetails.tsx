"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { gaReportUrl } from "./gaReportUrl";
import type { AuthorPerformance, PerformanceReport } from "./types";
import { formatNumber } from "./types";

const SHORT_LIST = 5;

function GaViews({ views, url, label }: { views: number | null; url?: string; label: string }) {
  if (!url) return <>{formatNumber(views)}</>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${formatNumber(views)} views, ${label}. Open in Google Analytics`}
      className="inline-flex items-center gap-1 text-[#504bdc] underline underline-offset-4 hover:text-black"
    >
      {formatNumber(views)} <ExternalLink aria-hidden="true" className="h-3 w-3" />
    </a>
  );
}

export function AuthorDetails({ author, traffic }: {
  author: AuthorPerformance;
  traffic: PerformanceReport["traffic"];
}) {
  const [showAll, setShowAll] = useState(false);
  const articles = author.viewed_articles;
  const shown = showAll ? articles : articles.slice(0, SHORT_LIST);
  const slugs = articles.map((article) => article.slug);
  const newSlugs = articles.filter((article) => article.new).map((article) => article.slug);

  return (
    <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <dl className="grid h-fit grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-xs tabular-nums">
        <dt className="text-[#666666]">Views, all articles</dt>
        <dd className="text-right font-bold"><GaViews views={author.views} url={gaReportUrl(traffic, slugs)} label={`all articles by ${author.name}`} /></dd>
        <dt className="text-[#666666]">Views, this month’s articles</dt>
        <dd className="text-right font-bold"><GaViews views={author.new_article_views} url={gaReportUrl(traffic, newSlugs)} label={`articles ${author.name} published this month`} /></dd>
        <dt className="text-[#666666]">Published, all time</dt><dd className="text-right font-bold">{formatNumber(author.total_published)}</dd>
        <dt className="text-[#666666]">Scheduled now</dt><dd className="text-right font-bold">{formatNumber(author.scheduled)}</dd>
        <dt className="text-[#666666]">Drafts now</dt><dd className="text-right font-bold">{formatNumber(author.drafts)}</dd>
      </dl>
      <div>
        <h3 className="text-xs font-bold text-black">Most-viewed articles this month</h3>
        {articles.length === 0 ? (
          <p className="mt-2 text-xs text-[#666666]">{author.views === null ? "Traffic data is not available." : "No recorded views this month."}</p>
        ) : (
          <ol className="mt-2 divide-y divide-[#eaeaea] text-xs">
            {shown.map((article) => (
              <li key={article.id} className="flex justify-between gap-4 py-2">
                <Link href={`/admin/posts/${article.id}`} className="min-w-0 truncate hover:text-[#504bdc] hover:underline">{article.title}</Link>
                <span className="shrink-0 tabular-nums"><GaViews views={article.views} url={gaReportUrl(traffic, [article.slug])} label={article.title} /></span>
              </li>
            ))}
          </ol>
        )}
        {articles.length > SHORT_LIST && (
          <button type="button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)} className="mt-2 cursor-pointer text-xs font-bold underline underline-offset-4 hover:text-[#504bdc]">
            {showAll ? `Show top ${SHORT_LIST}` : `Show all ${articles.length} viewed articles`}
          </button>
        )}
      </div>
      {articles.length > 0 && traffic.property_id && (
        <p className="text-xs text-[#666666] lg:col-span-2">
          View counts open Google Analytics with the same dates and articles{traffic.hosts?.length ? `, limited to ${traffic.hosts[0]}` : ""}. Newer visits can make its count slightly higher.
        </p>
      )}
    </div>
  );
}
