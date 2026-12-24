import { NextResponse } from 'next/server';
import { SITEMAP_PAGES, getSiteUrl, buildUrlsetXml, XML_RESPONSE_HEADERS } from '@/lib/sitemap';

// Audit F11 — main public hubs were missing from every sitemap output.
// Static list, no DB query: these are the section landing pages themselves.
export const revalidate = 3600;

export async function GET() {
  const siteUrl = getSiteUrl();
  const xml = buildUrlsetXml(
    SITEMAP_PAGES.map((path) => ({
      loc: `${siteUrl}${path}`,
      changefreq: 'weekly',
      priority: 0.8,
    }))
  );
  return new NextResponse(xml, { headers: XML_RESPONSE_HEADERS });
}
