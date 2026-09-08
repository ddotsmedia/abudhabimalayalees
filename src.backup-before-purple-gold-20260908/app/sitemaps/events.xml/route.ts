export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getSiteUrl, getSitemapEvents, buildUrlsetXml, XML_RESPONSE_HEADERS } from '@/lib/sitemap';

// SEO Phase 7.6 — events-only child sitemap, one of 3 new per-type
// sitemaps this phase adds. Same real gate as `getSitemapEvents` itself
// (`status: 'published'` — the exact gate `events.ts`'s own public
// `getById` procedure already enforces; not additionally filtered by
// `startDate`, since a past published event's own detail page remains
// real and reachable, see that function's own comment for the fuller
// reasoning). Real URL: `/events/[id]` — confirmed against the actual
// route file (`src/app/events/[id]/page.tsx`), not assumed from the
// `events` table's own unrelated `slug` column.
//
// `<image:image>` from the event's real `featuredImage` column when
// set (not fabricated), `image:title` = the event's own real `title`.
//
// Priority `0.6`/`weekly` per this phase's own explicit brief numbers.
//
// `revalidate = 3600` — same ISR choice as every sibling per-type
// route handler in this phase; see `jobs.xml/route.ts`'s own comment
// and BLOCKERS.md #240.
export const revalidate = 3600;

export async function GET() {
  const siteUrl = getSiteUrl();
  const eventList = await getSitemapEvents();
  const xml = buildUrlsetXml(
    eventList.map((e) => ({
      loc: `${siteUrl}/events/${e.id}`,
      lastmod: e.updatedAt,
      changefreq: 'weekly',
      priority: 0.6,
      image: e.featuredImage ? { loc: e.featuredImage, title: e.title } : undefined,
    }))
  );
  return new NextResponse(xml, { headers: XML_RESPONSE_HEADERS });
}
