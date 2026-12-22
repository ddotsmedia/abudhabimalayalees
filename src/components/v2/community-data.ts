import { and, desc, eq, gt, gte, isNull, lt, or } from 'drizzle-orm';
import { db } from '@/server/db';
import { businesses, events, infoArticles, jobs, posts } from '@/server/db/schema';

export type FeedItem = { key: string; kind: 'News' | 'Job' | 'Guide'; title: string; text: string | null; href: string; at: Date };

const plain = (html: string | null) => html?.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 220) || null;

/** Month being shown, as UTC midnight of day 1. `month` is "YYYY-MM"; anything else means the current month in Abu Dhabi. */
export function parseMonth(month: string | undefined, now = new Date()): Date {
  const m = /^(20\d{2})-(0[1-9]|1[0-2])$/.exec(month ?? '');
  if (m) return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 1));
  const [y, mo] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai', year: 'numeric', month: '2-digit' }).format(now).split('-').map(Number);
  return new Date(Date.UTC(y, mo - 1, 1));
}

// Published content only. Nothing here is personalised, so the page is the same for members and visitors.
export async function getCommunityData(month: Date) {
  const now = new Date();
  const GULF = 4 * 60 * 60 * 1000;
  const from = new Date(month.getTime() - GULF);
  const to = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1) - GULF);
  const liveEvent = eq(events.status, 'published');
  const [news, newJobs, guides, monthEvents, upcoming, shops] = await Promise.all([
    db.select({ id: posts.id, title: posts.title, slug: posts.slug, excerpt: posts.excerpt, content: posts.content, at: posts.publishedAt, createdAt: posts.createdAt }).from(posts).where(eq(posts.status, 'published')).orderBy(desc(posts.publishedAt)).limit(8),
    db.select({ id: jobs.id, title: jobs.title, company: jobs.company, area: jobs.area, at: jobs.createdAt }).from(jobs).where(and(eq(jobs.status, 'published'), or(isNull(jobs.expiresAt), gt(jobs.expiresAt, now)))).orderBy(desc(jobs.createdAt)).limit(5),
    db.select({ id: infoArticles.id, title: infoArticles.title, slug: infoArticles.slug, category: infoArticles.category, summary: infoArticles.summary, at: infoArticles.publishedAt, createdAt: infoArticles.createdAt }).from(infoArticles).where(eq(infoArticles.status, 'published')).orderBy(desc(infoArticles.publishedAt)).limit(5),
    db.select({ start: events.startDate }).from(events).where(and(liveEvent, gte(events.startDate, from), lt(events.startDate, to))),
    db.select({ id: events.id, title: events.title, start: events.startDate, venue: events.venue, city: events.city }).from(events).where(and(liveEvent, gte(events.endDate, now))).orderBy(events.startDate).limit(3),
    db.select({ id: businesses.id, name: businesses.name, category: businesses.category, area: businesses.area }).from(businesses).where(and(eq(businesses.status, 'published'), eq(businesses.verificationStatus, 'verified'))).orderBy(desc(businesses.verifiedAt)).limit(3),
  ]);

  const feed: FeedItem[] = [
    ...news.map((n) => ({ key: `n${n.id}`, kind: 'News' as const, title: n.title, text: plain(n.excerpt ?? n.content), href: `/news/${n.slug}`, at: n.at ?? n.createdAt })),
    ...newJobs.map((j) => ({ key: `j${j.id}`, kind: 'Job' as const, title: j.title, text: [j.company, j.area].filter(Boolean).join(' · '), href: `/jobs/${j.id}`, at: j.at })),
    ...guides.map((g) => ({ key: `g${g.id}`, kind: 'Guide' as const, title: g.title, text: g.summary, href: `/info/${g.category}/${g.slug}`, at: g.at ?? g.createdAt })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 10);

  const eventDays = new Set(monthEvents.map((e) => new Date(e.start.getTime() + GULF).getUTCDate()));
  return { feed, eventDays, upcoming, shops };
}
