export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getSiteUrl, getSitemapJobs, buildUrlsetXml, XML_RESPONSE_HEADERS } from '@/lib/sitemap';

// SEO Phase 7.6 — jobs-only child sitemap, one of 3 new per-type
// sitemaps this phase adds (the other 6 — businesses/categories/
// industries/products/classifieds/news — already existed from Business
// Directory Phase 13.2 / SEO Phase 3.1). Mirrors those exactly: same
// `getSiteUrl`/`buildUrlsetXml`/`XML_RESPONSE_HEADERS` shared helpers,
// same real gate as `getSitemapJobs` itself (`status: 'published'` AND
// not-yet-expired). Real URL: `/jobs/[id]`. Priority `0.9`/`daily` per
// this phase's own explicit brief numbers — a job board's own listings
// churn faster than any other entity type in this app, so the fastest
// crawl cadence of any sitemap here is a reasonable fit, not an
// arbitrary bump. No `<image:image>` — `jobs` has no image column at
// all (see `SitemapJobEntry`'s own comment in `src/lib/sitemap.ts`).
//
// `revalidate = 3600` — same ISR choice `src/app/sitemap.ts` already
// made for the combined sitemap, extended here (and to all 8 sibling
// per-type route handlers) for consistency rather than introducing a
// second, Redis-backed caching mechanism for the same family of
// routes. See BLOCKERS.md #240 for the fuller reasoning.
export const revalidate = 3600;

export async function GET() {
  const siteUrl = getSiteUrl();
  const jobList = await getSitemapJobs();
  const xml = buildUrlsetXml(
    jobList.map((j) => ({
      loc: `${siteUrl}/jobs/${j.id}`,
      lastmod: j.updatedAt,
      changefreq: 'daily',
      priority: 0.9,
    }))
  );
  return new NextResponse(xml, { headers: XML_RESPONSE_HEADERS });
}
