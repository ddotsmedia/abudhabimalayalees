import { NextResponse } from 'next/server';
import { getSiteUrl, buildSitemapIndexXml, XML_RESPONSE_HEADERS } from '@/lib/sitemap';

// Business Directory Phase 13.2 task 2 — `/sitemap_index.xml`, a real
// `<sitemapindex>` (not `<urlset>`) hand-rolled route handler, since
// Next's own multi-sitemap convention (`generateSitemaps()`) produces
// `/sitemap/0.xml`-style numeric paths rather than the named-index
// shape this task explicitly asks for. Lists the real per-type child
// sitemaps below — each one its own route handler under
// `src/app/sitemaps/*.xml/route.ts` — rather than duplicating any of
// their rows here; this file is only the index.
//
// A literal `.xml`-suffixed folder name (e.g. `businesses.xml/`) is a
// perfectly ordinary static path segment to Next's App Router — no
// bracket/paren special syntax involved — and was confirmed to compile
// and serve correctly with a real `pnpm build` + `curl` before this
// was considered done, so no fallback naming
// (`/sitemaps/businesses/route.ts`) was needed.
//
// SEO Phase 3.1 task 3 — added the 2 new per-type child sitemaps
// (`classifieds.xml`, `news.xml`) to this same list, same reasoning as
// the original 4 above. 6 children total at that point.
//
// SEO Phase 7.6 — added the 3 real remaining gaps against this app's
// own SEO Phase 7.3-labeled brief (`jobs.xml`, `profiles.xml`,
// `events.xml`) — 9 children total now. Also added
// `revalidate = 3600`, the same ISR choice now applied to every
// sitemap route handler in this app (see
// `src/app/sitemaps/jobs.xml/route.ts`'s own comment and BLOCKERS.md
// #240).
export const revalidate = 3600;

export async function GET() {
  const siteUrl = getSiteUrl();
  const xml = buildSitemapIndexXml([
    `${siteUrl}/sitemaps/businesses.xml`,
    `${siteUrl}/sitemaps/categories.xml`,
    `${siteUrl}/sitemaps/industries.xml`,
    `${siteUrl}/sitemaps/products.xml`,
    `${siteUrl}/sitemaps/classifieds.xml`,
    `${siteUrl}/sitemaps/news.xml`,
    `${siteUrl}/sitemaps/jobs.xml`,
    `${siteUrl}/sitemaps/profiles.xml`,
    `${siteUrl}/sitemaps/events.xml`,
    `${siteUrl}/sitemaps/hubs.xml`,
    `${siteUrl}/sitemaps/info.xml`,
  ]);
  return new NextResponse(xml, { headers: XML_RESPONSE_HEADERS });
}
