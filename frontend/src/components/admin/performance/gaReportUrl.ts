import type { PerformanceReport } from "./types";

/**
 * Link to the "Pages and screens" report in Google Analytics for the same dates, site
 * address and articles as the CMS figures. Google does not document this format; it
 * follows the links built by Google Site Kit. Filters use the names from the Analytics
 * interface, so it is "hostname" here and "hostName" in the Data API.
 */
export function gaReportUrl(traffic: PerformanceReport["traffic"], slugs: string[]) {
  const { property_id: propertyId, hosts, start_date: start, end_date: end } = traffic;
  if (!propertyId || !start || !end || slugs.length === 0) return undefined;

  const filter = (fieldName: string, expressionList: string[]) => ({
    type: 1, fieldName, evaluationType: 1, expressionList, complement: false, isCaseSensitive: true, expression: "",
  });
  const filters = [filter("unifiedPagePathScreen", slugs.map((slug) => `/${slug}`))];
  if (hosts?.length) filters.push(filter("hostname", hosts));

  const params = [
    "_u..nav=maui",
    `_u.date00=${start.replaceAll("-", "")}`,
    `_u.date01=${end.replaceAll("-", "")}`,
    `_r..dataFilters=${JSON.stringify(filters)}`,
  ].join("&");
  return `https://analytics.google.com/analytics/web/#/p${propertyId}/reports/explorer?params=${encodeURIComponent(params)}&r=all-pages-and-screens&collectionId=life-cycle`;
}
