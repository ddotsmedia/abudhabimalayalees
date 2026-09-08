export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getSiteUrl, getSitemapNews, buildUrlsetXml, XML_RESPONSE_HEADERS } from '@/lib/sitemap';

// SEO Phase 3.1 task 3 — news-only child sitemap, mirroring the 4
// existing Business Directory Phase 13.2 per-type child route
// handlers exactly. Same gating as `getSitemapNews` itself (`status:
// 'published'` — the same real gate `news.ts`'s own `list`/`getBySlug`
// procedures enforce). Same `weekly`/`0.6` cadence as the combined
// `/sitemap.xml`'s own news entries — see that file's header comment
// for why `weekly` was chosen (undocumented by the brief).
//
// SEO Phase 7.6 — added `revalidate = 3600`, the same ISR choice now
// applied uniformly to every sitemap route handler in this app; see
// `src/app/sitemaps/jobs.xml/route.ts`'s own comment and BLOCKERS.md
// #240.
export const revalidate = 3600;

export async function GET() {
  const siteUrl = getSiteUrl();
  const newsList = await getSitemapNews();
  const xml = buildUrlsetXml(
    newsList.map((n) => ({
      loc: `${siteUrl}/news/${n.slug}`,
      lastmod: n.updatedAt,
      changefreq: 'weekly',
      priority: 0.6,
    }))
  );
  return new NextResponse(xml, { headers: XML_RESPONSE_HEADERS });
}
