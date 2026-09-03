export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getSiteUrl, getSitemapProducts, buildUrlsetXml, XML_RESPONSE_HEADERS } from '@/lib/sitemap';

// Business Directory Phase 13.2 task 2 — products-only child sitemap.
// Real nested URL (`/business-directory/[businessId]/products/
// [productId]`), same `weekly`/`0.6` cadence as the combined
// `/sitemap.xml`'s own product entries — see that file's comment for
// why `weekly` was chosen for products (undocumented by the brief).
//
// SEO Phase 7.6 — added `revalidate = 3600`, the same ISR choice now
// applied uniformly to every sitemap route handler in this app; see
// `src/app/sitemaps/jobs.xml/route.ts`'s own comment and BLOCKERS.md
// #240.
export const revalidate = 3600;

export async function GET() {
  const siteUrl = getSiteUrl();
  const productList = await getSitemapProducts();
  const xml = buildUrlsetXml(
    productList.map((p) => ({
      loc: `${siteUrl}/business-directory/${p.businessId}/products/${p.productId}`,
      lastmod: p.updatedAt,
      changefreq: 'weekly',
      priority: 0.6,
    }))
  );
  return new NextResponse(xml, { headers: XML_RESPONSE_HEADERS });
}
