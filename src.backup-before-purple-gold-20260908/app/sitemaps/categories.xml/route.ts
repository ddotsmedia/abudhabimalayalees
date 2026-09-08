export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getSiteUrl, getSitemapCategories, buildUrlsetXml, XML_RESPONSE_HEADERS } from '@/lib/sitemap';

// Business Directory Phase 13.2 task 2 — categories-only child
// sitemap. No `lastmod` (see `src/lib/sitemap.ts`'s own comment on why
// `product_categories` has no genuine modification timestamp to back
// one).
//
// SEO Phase 7.6 — priority bumped `0.5` -> `0.7` (this phase's own
// explicit brief number for categories). The prior `0.5` was never a
// deliberate categories-specific decision — SEO Phase 3.1's own
// comment on this file's history says plainly "categories/industries/
// products are untouched — this task doesn't name them, so Phase
// 13.2's existing values stand," i.e. `0.5` was an inherited default
// from before any phase had actually specified a categories priority,
// not a considered choice being overridden here. `monthly` is
// unchanged (this phase's own number matches it exactly). Also added
// `revalidate = 3600`, the same ISR choice now applied uniformly to
// every sitemap route handler in this app — see
// `src/app/sitemaps/jobs.xml/route.ts`'s own comment and BLOCKERS.md
// #240.
export const revalidate = 3600;

export async function GET() {
  const siteUrl = getSiteUrl();
  const categoryList = await getSitemapCategories();
  const xml = buildUrlsetXml(
    categoryList.map((c) => ({
      loc: `${siteUrl}/categories/${c.slug}`,
      changefreq: 'monthly',
      priority: 0.7,
    }))
  );
  return new NextResponse(xml, { headers: XML_RESPONSE_HEADERS });
}
