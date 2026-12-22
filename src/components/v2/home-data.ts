import { and, count, desc, eq, gt, gte, isNull, or, sql } from 'drizzle-orm';
import { db } from '@/server/db';
import { businesses, events, jobs, classifieds, infoArticles, posts } from '@/server/db/schema';

// Every value below comes from the DB; empty results render designed empty states (never placeholders).
export async function getHomeData() {
  const now = new Date();
  const pubBiz = eq(businesses.status, 'published');
  const [bizCount, medicalCount, restaurantCount, jobCount, eventCount, classifiedCount, newsCount, areas, featured, upcoming, latestJobs, guides] = await Promise.all([
    db.select({ n: count() }).from(businesses).where(pubBiz),
    db.select({ n: count() }).from(businesses).where(and(pubBiz, eq(businesses.category, 'medical'))),
    db.select({ n: count() }).from(businesses).where(and(pubBiz, eq(businesses.category, 'restaurant'))),
    db.select({ n: count() }).from(jobs).where(and(eq(jobs.status, 'published'), or(isNull(jobs.expiresAt), gt(jobs.expiresAt, now)))),
    db.select({ n: count() }).from(events).where(and(eq(events.status, 'published'), gte(events.endDate, now))),
    db.select({ n: count() }).from(classifieds).where(eq(classifieds.status, 'active')),
    db.select({ n: count() }).from(posts).where(eq(posts.status, 'published')),
    db
      .select({ area: businesses.area, n: count() })
      .from(businesses)
      .where(and(pubBiz, sql`${businesses.area} is not null and ${businesses.area} <> ''`))
      .groupBy(businesses.area)
      .orderBy(desc(count()))
      .limit(8),
    db
      .select({
        id: businesses.id,
        name: businesses.name,
        category: businesses.category,
        area: businesses.area,
        whatsapp: businesses.whatsapp,
        description: businesses.description,
        phone: businesses.phone,
        coverImageUrl: businesses.coverImageUrl,
        latitude: businesses.latitude,
        longitude: businesses.longitude,
        createdAt: businesses.createdAt,
        verified: sql<boolean>`${businesses.verificationStatus} = 'verified'`,
      })
      .from(businesses)
      .where(and(pubBiz, or(eq(businesses.isFeatured, true), eq(businesses.verificationStatus, 'verified'))))
      .orderBy(desc(businesses.isFeatured), desc(businesses.verifiedAt), desc(businesses.createdAt))
      .limit(3),
    db
      .select({ id: events.id, title: events.title, startDate: events.startDate, venue: events.venue, city: events.city })
      .from(events)
      .where(and(eq(events.status, 'published'), gte(events.endDate, now)))
      .orderBy(events.startDate)
      .limit(3),
    db
      .select({ id: jobs.id, title: jobs.title, company: jobs.company, area: jobs.area, type: jobs.employmentType })
      .from(jobs)
      .where(and(eq(jobs.status, 'published'), or(isNull(jobs.expiresAt), gt(jobs.expiresAt, now))))
      .orderBy(desc(jobs.createdAt))
      .limit(3),
    db
      .select({ id: infoArticles.id, title: infoArticles.title, slug: infoArticles.slug, category: infoArticles.category, summary: infoArticles.summary })
      .from(infoArticles)
      .where(eq(infoArticles.status, 'published'))
      .orderBy(desc(infoArticles.publishedAt))
      .limit(3),
  ]);

  return {
    counts: {
      businesses: bizCount[0].n,
      doctors: medicalCount[0].n,
      restaurants: restaurantCount[0].n,
      jobs: jobCount[0].n,
      events: eventCount[0].n,
      classifieds: classifiedCount[0].n,
      news: newsCount[0].n,
    },
    areas: areas.map((a) => a.area as string),
    featured,
    upcoming,
    latestJobs,
    guides,
    now: now.getTime(),
  };
}
