import { and, desc, eq, gt, gte, isNull, lt, or } from 'drizzle-orm';
import { db } from '@/server/db';
import { businesses, classifieds, events, infoArticles, jobs, memberOffers, posts } from '@/server/db/schema';
import { getSetting } from '@/lib/settings';

export const FEED_KINDS = ['News', 'Event', 'Job', 'Room', 'Classified', 'Offer', 'Business', 'Guide'] as const;
export type FeedKind = (typeof FEED_KINDS)[number];
export type FeedItem = { key: string; kind: FeedKind; title: string; text: string | null; href: string; at: Date };

const plain = (html: string | null) => html?.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 220) || null;

/** Month being shown, as UTC midnight of day 1. `month` is "YYYY-MM"; anything else means the current month in Abu Dhabi. */
export function parseMonth(month: string | undefined, now = new Date()): Date {
  const m = /^(20\d{2})-(0[1-9]|1[0-2])$/.exec(month ?? '');
  if (m) return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 1));
  const [y, mo] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai', year: 'numeric', month: '2-digit' }).format(now).split('-').map(Number);
  return new Date(Date.UTC(y, mo - 1, 1));
}

// Days with a fixed date, plus festivals whose date is confirmed for the year. Eid follows the moon and is announced, so it is not here.
const EVERY_YEAR: Record<string, string> = {
  '01-01': 'New Year', '01-26': 'Republic Day of India', '08-15': 'Independence Day of India', '10-02': 'Gandhi Jayanti', '11-01': 'Kerala Piravi',
  '11-03': 'UAE Flag Day', '12-02': 'UAE National Day (Eid Al Etihad)', '12-03': 'UAE National Day holiday', '12-25': 'Christmas',
};
// Vishu and Thiruvonam 2027: publicholidays.in and officeholidays.com, read on 25 December 2026. Add the next year when Kerala publishes its list.
const ONE_YEAR: Record<string, string> = { '2027-04-15': 'Vishu', '2027-09-12': 'Thiruvonam' };

/** Special days of a month: day number and name. */
export function specialDays(month: Date): { day: number; name: string }[] {
  const ym = month.toISOString().slice(0, 7);
  return Array.from({ length: 31 }, (_, i) => {
    const dd = String(i + 1).padStart(2, '0');
    return { day: i + 1, name: ONE_YEAR[`${ym}-${dd}`] ?? EVERY_YEAR[`${ym.slice(5)}-${dd}`] ?? '' };
  }).filter((d) => d.name);
}

// Published content only. Nothing here is personalised, so the page is the same for members and visitors.
export async function getCommunityData(month: Date) {
  const now = new Date();
  const GULF = 4 * 60 * 60 * 1000;
  const from = new Date(month.getTime() - GULF);
  const to = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1) - GULF);
  const liveEvent = eq(events.status, 'published');
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(now);
  const [news, newJobs, guides, monthEvents, upcoming, shops, newEvents, ads, offers, newShops, groupUrl] = await Promise.all([
    db.select({ id: posts.id, title: posts.title, slug: posts.slug, excerpt: posts.excerpt, content: posts.content, at: posts.publishedAt, createdAt: posts.createdAt }).from(posts).where(eq(posts.status, 'published')).orderBy(desc(posts.publishedAt)).limit(8),
    db.select({ id: jobs.id, title: jobs.title, company: jobs.company, area: jobs.area, at: jobs.createdAt }).from(jobs).where(and(eq(jobs.status, 'published'), or(isNull(jobs.expiresAt), gt(jobs.expiresAt, now)))).orderBy(desc(jobs.createdAt)).limit(5),
    db.select({ id: infoArticles.id, title: infoArticles.title, slug: infoArticles.slug, category: infoArticles.category, summary: infoArticles.summary, at: infoArticles.publishedAt, createdAt: infoArticles.createdAt }).from(infoArticles).where(eq(infoArticles.status, 'published')).orderBy(desc(infoArticles.publishedAt)).limit(5),
    db.select({ id: events.id, title: events.title, start: events.startDate }).from(events).where(and(liveEvent, gte(events.startDate, from), lt(events.startDate, to))).orderBy(events.startDate).limit(60),
    db.select({ id: events.id, title: events.title, start: events.startDate, venue: events.venue, city: events.city }).from(events).where(and(liveEvent, gte(events.endDate, now))).orderBy(events.startDate).limit(3),
    db.select({ id: businesses.id, name: businesses.name, category: businesses.category, area: businesses.area }).from(businesses).where(and(eq(businesses.status, 'published'), eq(businesses.verificationStatus, 'verified'))).orderBy(desc(businesses.verifiedAt)).limit(3),
    db.select({ id: events.id, title: events.title, start: events.startDate, venue: events.venue, city: events.city, at: events.createdAt }).from(events).where(and(liveEvent, gte(events.endDate, now))).orderBy(desc(events.createdAt)).limit(6),
    db.select({ id: classifieds.id, title: classifieds.title, category: classifieds.category, area: classifieds.uaeArea, price: classifieds.price, at: classifieds.createdAt }).from(classifieds).where(and(eq(classifieds.status, 'active'), eq(classifieds.needsReview, false), gt(classifieds.expiresAt, now))).orderBy(desc(classifieds.createdAt)).limit(10),
    db.select({ id: memberOffers.id, name: memberOffers.businessName, offer: memberOffers.offer, area: memberOffers.area, at: memberOffers.createdAt }).from(memberOffers).where(and(eq(memberOffers.isPublished, true), or(isNull(memberOffers.validUntil), gte(memberOffers.validUntil, today)))).orderBy(desc(memberOffers.createdAt)).limit(5),
    db.select({ id: businesses.id, name: businesses.name, area: businesses.area, at: businesses.createdAt }).from(businesses).where(eq(businesses.status, 'published')).orderBy(desc(businesses.createdAt)).limit(5),
    getSetting('site_config:community_whatsapp_url').catch(() => null),
  ]);

  const line = (...parts: (string | null | false)[]) => parts.filter(Boolean).join(' · ') || null;
  const when = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Dubai' });
  const feed: FeedItem[] = [
    ...news.map((n) => ({ key: `n${n.id}`, kind: 'News' as const, title: n.title, text: plain(n.excerpt ?? n.content), href: `/news/${n.slug}`, at: n.at ?? n.createdAt })),
    ...newEvents.map((e) => ({ key: `e${e.id}`, kind: 'Event' as const, title: e.title, text: line(when.format(e.start), e.venue ?? e.city), href: `/events/${e.id}`, at: e.at })),
    ...newJobs.map((j) => ({ key: `j${j.id}`, kind: 'Job' as const, title: j.title, text: line(j.company, j.area), href: `/jobs/${j.id}`, at: j.at })),
    ...ads.map((c) => ({ key: `c${c.id}`, kind: c.category === 'rooms' ? ('Room' as const) : ('Classified' as const), title: c.title, text: line(c.area, c.price != null && `AED ${Number(c.price).toLocaleString('en-US')}`), href: `/classifieds/${c.id}`, at: c.at })),
    ...offers.map((o) => ({ key: `o${o.id}`, kind: 'Offer' as const, title: `${o.name}: ${o.offer}`, text: o.area, href: '/offers', at: o.at })),
    ...newShops.map((b) => ({ key: `b${b.id}`, kind: 'Business' as const, title: b.name, text: line('New in our business list', b.area), href: `/business-directory/${b.id}`, at: b.at })),
    ...guides.map((g) => ({ key: `g${g.id}`, kind: 'Guide' as const, title: g.title, text: g.summary, href: `/info/${g.category}/${g.slug}`, at: g.at ?? g.createdAt })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  const days = monthEvents.map((e) => ({ day: new Date(e.start.getTime() + GULF).getUTCDate(), name: e.title, href: `/events/${e.id}` }));
  return { feed, days, upcoming, shops, groupUrl: groupUrl && /^https:\/\//.test(groupUrl) ? groupUrl : null };
}
