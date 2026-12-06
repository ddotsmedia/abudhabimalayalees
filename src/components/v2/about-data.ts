import { and, count, eq } from 'drizzle-orm';
import { db } from '@/server/db';
import { members, events, businesses, galleryImages } from '@/server/db/schema';
import { getSetting } from '@/lib/settings';

export async function getAbout() {
  const [[m], [e], [b], gallery, wa, email] = await Promise.all([
    db.select({ n: count() }).from(members),
    db.select({ n: count() }).from(events).where(eq(events.status, 'published')),
    db.select({ n: count() }).from(businesses).where(eq(businesses.status, 'published')),
    db.select({ id: galleryImages.id, url: galleryImages.url, title: galleryImages.title }).from(galleryImages).where(and(eq(galleryImages.isPublished, true))).orderBy(galleryImages.createdAt).limit(4),
    getSetting('site_config:community_whatsapp_url').catch(() => null),
    getSetting('site_config:contact_email').catch(() => null),
  ]);
  return { members: m.n, events: e.n, businesses: b.n, gallery, wa: wa && /^https:\/\//.test(wa) ? wa : null, email: email && /^[^\s@]+@[^\s@]+$/.test(email) ? email : null };
}
