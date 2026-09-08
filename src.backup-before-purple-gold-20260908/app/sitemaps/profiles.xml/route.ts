export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getSiteUrl, getSitemapMembers, buildUrlsetXml, XML_RESPONSE_HEADERS } from '@/lib/sitemap';

// SEO Phase 7.6 — public-member-profile child sitemap, one of 3 new
// per-type sitemaps this phase adds. Same real gate as
// `getSitemapMembers` itself (`showOnDirectory: true` AND
// `isPubliclyVisible: true` AND `profileVisibility: 'public'` — the
// exact unauthenticated-viewer branch `members.ts`'s own fully-public
// list query already uses, respecting Registration Phase 1.5's
// visibility tiers rather than bypassing them).
//
// Real URL: handle-first, `/directory/[id]` fallback — the exact same
// convention Registration Phase 2.4 already established for every
// other member-facing link in this app (e.g.
// `similar-profiles-section.tsx`'s own `profile.profileHandle ?
// \`/${profile.profileHandle}\` : \`/directory/${profile.id}\``,
// reused verbatim here, not reinvented). Note `/[handle]` itself is a
// redirect to `/directory/[id]` (see `src/app/[handle]/page.tsx`), not
// a second page implementation — still the real, established canonical
// link this app's own UI already emits for a member with a handle set,
// so it's used here too rather than only ever emitting the
// always-final `/directory/[id]` URL.
//
// `<image:image>` from the member's real `photo` column when set (not
// fabricated — members with no uploaded photo simply get no image
// entry), `image:title` = the member's own real `name`.
//
// Priority `0.7`/`weekly` per this phase's own explicit brief numbers.
//
// `revalidate = 3600` — same ISR choice as every sibling per-type
// route handler in this phase; see `jobs.xml/route.ts`'s own comment
// and BLOCKERS.md #240.
export const revalidate = 3600;

export async function GET() {
  const siteUrl = getSiteUrl();
  const memberList = await getSitemapMembers();
  const xml = buildUrlsetXml(
    memberList.map((m) => ({
      loc: m.profileHandle ? `${siteUrl}/${m.profileHandle}` : `${siteUrl}/directory/${m.id}`,
      lastmod: m.updatedAt,
      changefreq: 'weekly',
      priority: 0.7,
      image: m.photo ? { loc: m.photo, title: m.name } : undefined,
    }))
  );
  return new NextResponse(xml, { headers: XML_RESPONSE_HEADERS });
}
