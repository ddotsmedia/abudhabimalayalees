import { NextResponse } from 'next/server';
import { getSiteUrl, getSitemapCategories, buildUrlsetXml, XML_RESPONSE_HEADERS } from '@/lib/sitemap';

// Business Directory Phase 13.2 task 2 — categories-only child
// sitemap, same `monthly`/`0.5` cadence as the combined `/sitemap.xml`
// and no `lastmod` (see `src/lib/sitemap.ts`'s own comment on why
// `product_categories` has no genuine modification timestamp to back
// one).
export async function GET() {
  const siteUrl = getSiteUrl();
  const categoryList = await getSitemapCategories();
  const xml = buildUrlsetXml(
    categoryList.map((c) => ({
      loc: `${siteUrl}/categories/${c.slug}`,
      changefreq: 'monthly',
      priority: 0.5,
    }))
  );
  return new NextResponse(xml, { headers: XML_RESPONSE_HEADERS });
}
