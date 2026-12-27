import type { PerformanceReport } from "./types";

// Analytics operator codes. Code 1, used by Site Kit, reads only the first value of a list.
const MATCHES_EXACTLY = 8;
const ENDS_WITH = 5;

/**
 * Link to the "Pages and screens" report in Google Analytics for the same dates, site
 * address and articles as the CMS figures. Google does not document this format; it
 * follows the links built by Google Site Kit. Filters use the names from the Analytics
 * interface, so it is "hostname" here and "hostName" in the Data API.
 */
export function gaReportUrl(traffic: PerformanceReport["traffic"], slugs: string[]) {
  const { property_id: propertyId, hosts, start_date: start, end_date: end } = traffic;
  if (!propertyId || !start || !end || slugs.length === 0) return undefined;

  const filter = (fieldName: string, evaluationType: number, expressionList: string[]) => ({
    type: 1, fieldName, evaluationType, expressionList, complement: false, isCaseSensitive: true, expression: "",
  });
  const filters = [filter("unifiedPagePathScreen", MATCHES_EXACTLY, slugs.map((slug) => `/${slug}`))];
  // The first host is the bare domain, so this also covers "www.".
  if (hosts?.length) filters.push(filter("hostname", ENDS_WITH, [hosts[0]]));

  const params = [
    "_u..nav=maui",
    `_u.date00=${start.replaceAll("-", "")}`,
    `_u.date01=${end.replaceAll("-", "")}`,
    `_r..dataFilters=${JSON.stringify(filters)}`,
  ].join("&");
  return `https://analytics.google.com/analytics/web/#/p${propertyId}/reports/explorer?params=${encodeURIComponent(params)}&r=all-pages-and-screens&collectionId=life-cycle`;
}
