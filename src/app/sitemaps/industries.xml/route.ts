import { NextResponse } from 'next/server';
import { getSiteUrl, getSitemapIndustries, buildUrlsetXml, XML_RESPONSE_HEADERS } from '@/lib/sitemap';

// Business Directory Phase 13.2 task 2 — industries-only child
// sitemap, same `monthly`/`0.5` cadence and no-`lastmod` reasoning as
// `categories.xml/route.ts` (industries also has only `createdAt`).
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
