import { NextResponse } from 'next/server';
import { getSiteUrl, getSitemapBusinesses, buildUrlsetXml, XML_RESPONSE_HEADERS } from '@/lib/sitemap';

// Business Directory Phase 13.2 task 2 — one of the 4 real hand-rolled
// child sitemaps `/sitemap_index.xml` lists. `businesses.xml` as a
// literal folder-name segment (not a Next special-syntax segment —
// no brackets/parens) compiles and routes fine under Next 16's App
// Router, verified with a real build + curl (see this phase's own
// PROMPTS.md write-up) — so the brief's own fallback ("use the nearest
// working equivalent like `/sitemaps/businesses/route.ts`" if a
// literal `.xml` segment didn't work) wasn't needed.
//
// Mirrors the business half of the combined `/sitemap.xml` exactly —
// same gating (`status: 'published'`), same `weekly`/`0.7` cadence —
// via the shared `src/lib/sitemap.ts` helpers, not a second copy of
// the query.
export async function GET() {
  const siteUrl = getSiteUrl();
  const businessList = await getSitemapBusinesses();
  const xml = buildUrlsetXml(
    businessList.map((b) => ({
      loc: `${siteUrl}/business-directory/${b.id}`,
      lastmod: b.updatedAt,
      changefreq: 'weekly',
      priority: 0.7,
    }))
  );
  return new NextResponse(xml, { headers: XML_RESPONSE_HEADERS });
}
