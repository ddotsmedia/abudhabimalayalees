import { NextResponse } from 'next/server';
import { getSiteUrl, buildUrlsetXml, XML_RESPONSE_HEADERS } from '@/lib/sitemap';

// Audit F11 — main public hubs were missing from every sitemap output.
// Static list, no DB query: these are the section landing pages themselves.
export const revalidate = 3600;

const HUB_PATHS = ['/directory', '/business-directory', '/industries', '/jobs', '/events', '/news', '/classifieds'];

export async function GET() {
  const siteUrl = getSiteUrl();
  const xml = buildUrlsetXml(
    HUB_PATHS.map((path) => ({
      loc: `${siteUrl}${path}`,
      changefreq: 'weekly',
      priority: 0.8,
    }))
  );
  return new NextResponse(xml, { headers: XML_RESPONSE_HEADERS });
}
