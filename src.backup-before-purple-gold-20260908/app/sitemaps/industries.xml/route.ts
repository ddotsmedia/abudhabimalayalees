export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getSiteUrl, getSitemapIndustries, buildUrlsetXml, XML_RESPONSE_HEADERS } from '@/lib/sitemap';

// Business Directory Phase 13.2 task 2 — industries-only child
// sitemap, same `monthly`/`0.5` cadence and no-`lastmod` reasoning as
// `categories.xml/route.ts` (industries also has only `createdAt`).
// Unlike categories, this phase's brief doesn't name industries at
// all, so `0.5` stands unchanged (there's no explicit replacement
// number to weigh here the way there was for categories — see that
// file's own comment).
//
// SEO Phase 7.6 — added `revalidate = 3600`, the same ISR choice now
// applied uniformly to every sitemap route handler in this app; see
// `src/app/sitemaps/jobs.xml/route.ts`'s own comment and BLOCKERS.md
// #240.
export const revalidate = 3600;

export async function GET() {
  const siteUrl = getSiteUrl();
  const industryList = await getSitemapIndustries();
  const xml = buildUrlsetXml(
    industryList.map((i) => ({
      loc: `${siteUrl}/industries/${i.slug}`,
      changefreq: 'monthly',
      priority: 0.5,
    }))
  );
  return new NextResponse(xml, { headers: XML_RESPONSE_HEADERS });
}
