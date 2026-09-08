export const dynamic = 'force-dynamic';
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
// same gating (`status: 'published'`), same `weekly` cadence — via the
// shared `src/lib/sitemap.ts` helpers, not a second copy of the query.
//
// SEO Phase 3.1 — priority bumped `0.7` -> `0.8` here too, to stay
// consistent with the same bump made to `src/app/sitemap.ts`'s own
// business entries (this task's own explicit new number). Caught via
// this phase's own `curl` verification: this file still read `0.7`
// after the combined sitemap was updated, since this task's brief only
// named the combined `/sitemap.xml` explicitly — fixed here since the
// two are meant to describe the same real URLs identically. See
// BLOCKERS.md.
//
// SEO Phase 7.6 — added a real `<image:image>` entry from the
// business's own uploaded `logoUrl` (not fabricated; businesses with
// no logo simply get no image entry) plus `revalidate = 3600`, the
// same ISR choice now applied uniformly to every sitemap route handler
// in this app (see `src/app/sitemaps/jobs.xml/route.ts`'s own comment
// and BLOCKERS.md #240 for the fuller caching-approach reasoning).
export const revalidate = 3600;

export async function GET() {
  const siteUrl = getSiteUrl();
  const businessList = await getSitemapBusinesses();
  const xml = buildUrlsetXml(
    businessList.map((b) => ({
      loc: `${siteUrl}/business-directory/${b.id}`,
      lastmod: b.updatedAt,
      changefreq: 'weekly',
      priority: 0.8,
      image: b.logoUrl ? { loc: b.logoUrl, title: b.name } : undefined,
    }))
  );
  return new NextResponse(xml, { headers: XML_RESPONSE_HEADERS });
}
