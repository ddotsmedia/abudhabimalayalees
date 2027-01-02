import { and, desc, eq, gte } from 'drizzle-orm';
import { buildRss } from '@/lib/rss';
import { getSiteUrl } from '@/lib/sitemap';
import { db } from '@/server/db';
import { events, posts } from '@/server/db/schema';

export const dynamic = 'force-dynamic';

// News and coming events, so search engines and readers see new items quickly.
export async function GET() {
  const site = getSiteUrl();
  const [news, coming] = await Promise.all([
    db.select({ title: posts.title, slug: posts.slug, excerpt: posts.excerpt, at: posts.publishedAt }).from(posts).where(eq(posts.status, 'published')).orderBy(desc(posts.publishedAt)).limit(30),
    db.select({ id: events.id, title: events.title, excerpt: events.shortDescription, at: events.createdAt }).from(events).where(and(eq(events.status, 'published'), gte(events.endDate, new Date()))).orderBy(events.startDate).limit(30),
  ]);
  const items = [
    ...news.map((n) => ({ title: n.title, link: `${site}/news/${n.slug}`, description: n.excerpt, at: n.at })),
    ...coming.map((e) => ({ title: e.title, link: `${site}/events/${e.id}`, description: e.excerpt, at: e.at })),
  ];
  const xml = buildRss({ title: 'Abudhabi Malayalees: news and events', link: site, description: 'Malayalee community news and events in Abu Dhabi.', items });
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=900' } });
}
