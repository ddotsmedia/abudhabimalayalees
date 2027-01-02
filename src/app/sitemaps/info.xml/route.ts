import { NextResponse } from 'next/server';
import { getSiteUrl, getSitemapInfo, getSitemapQuestions, buildUrlsetXml, XML_RESPONSE_HEADERS } from '@/lib/sitemap';

export const dynamic = 'force-dynamic';

export async function GET() {
  const siteUrl = getSiteUrl();
  const [guides, questions] = await Promise.all([getSitemapInfo(), getSitemapQuestions()]);
  const xml = buildUrlsetXml([...guides.map((g) => ({ loc: `${siteUrl}/info/${g.category}/${g.slug}`, lastmod: g.updatedAt, changefreq: 'monthly', priority: 0.8 })), ...questions.map((q) => ({ loc: `${siteUrl}/ask/${q.slug}`, changefreq: 'weekly', priority: 0.5 }))]);
  return new NextResponse(xml, { headers: XML_RESPONSE_HEADERS });
}
