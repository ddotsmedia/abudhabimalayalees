export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getSiteUrl, getSitemapClassifieds, buildUrlsetXml, XML_RESPONSE_HEADERS } from '@/lib/sitemap';

// SEO Phase 3.1 task 3 — classifieds-only child sitemap, mirroring the
// 4 existing Business Directory Phase 13.2 per-type child route
// handlers exactly. Same gating as `getSitemapClassifieds` itself
// (`status: 'active'`, not-yet-expired, `needsReview: false` — the same
// real gate `classifieds.ts`'s own `list` procedure enforces). Same
// `daily`/`0.7` cadence as the combined `/sitemap.xml`'s own classifieds
// entries (this task's own explicit numbers).
//
// SEO Phase 7.6 — added `revalidate = 3600`, the same ISR choice now
// applied uniformly to every sitemap route handler in this app; see
// `src/app/sitemaps/jobs.xml/route.ts`'s own comment and BLOCKERS.md
// #240.
export const revalidate = 3600;

export async function GET() {
  const siteUrl = getSiteUrl();
  const classifiedList = await getSitemapClassifieds();
  const xml = buildUrlsetXml(
    classifiedList.map((c) => ({
      loc: `${siteUrl}/classifieds/${c.id}`,
      lastmod: c.updatedAt,
      changefreq: 'daily',
      priority: 0.7,
    }))
  );
  return new NextResponse(xml, { headers: XML_RESPONSE_HEADERS });
}
