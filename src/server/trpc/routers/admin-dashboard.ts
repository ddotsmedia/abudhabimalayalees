import { count, desc, eq, gte, inArray, or, sql } from 'drizzle-orm';
import type { AnyPgColumn, PgTable } from 'drizzle-orm/pg-core';
import { createTRPCRouter, adminProcedure } from '@/server/trpc/trpc';
import type { db as Db } from '@/server/db';
import { countWaitingPosts } from '@/server/trpc/routers/approvals';
import {
  admGroupRegistrations,
  businessReviews,
  businesses,
  caseStudies,
  classifieds,
  events,
  galleryImages,
  infoArticles,
  jobs,
  llhRegistrations,
  members,
  partnerRequests,
  posts,
  verificationRequests,
} from '@/server/db/schema';

const CHART_DAYS = 30;
const RECENT = 6;

const total = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;

/** Everything waiting for an admin decision. Also feeds the numbers in the side menu. */
async function getPending(db: typeof Db) {
  const [group, llh, business, verifications, reviews, caseStudiesWaiting, postsWaiting, partners] = await Promise.all([
    total(db.select({ n: count() }).from(admGroupRegistrations).where(eq(admGroupRegistrations.status, 'pending'))),
    total(db.select({ n: count() }).from(llhRegistrations).where(eq(llhRegistrations.status, 'pending'))),
    // same rule as the "Awaiting review" filter on /admin/businesses
    total(db.select({ n: count() }).from(businesses).where(inArray(businesses.verificationStatus, ['unverified', 'pending']))),
    total(db.select({ n: count() }).from(verificationRequests).where(eq(verificationRequests.status, 'pending'))),
    total(db.select({ n: count() }).from(businessReviews).where(or(eq(businessReviews.moderationStatus, 'pending'), eq(businessReviews.moderationStatus, 'flagged')))),
    total(db.select({ n: count() }).from(caseStudies).where(eq(caseStudies.isPublished, false))),
    countWaitingPosts(db),
    db.$count(partnerRequests, eq(partnerRequests.status, 'pending')),
  ]);
  return { group, llh, business, verifications, reviews, caseStudies: caseStudiesWaiting, posts: postsWaiting, partners };
}

export const adminDashboardRouter = createTRPCRouter({
  pending: adminProcedure.query(({ ctx }) => getPending(ctx.db)),

  overview: adminProcedure.query(async ({ ctx }) => {
    const { db } = ctx;
    const weekAgo = new Date(Date.now() - 7 * 86_400_000);
    const all = (table: PgTable) => total(db.select({ n: count() }).from(table));
    const withWeek = async (table: PgTable, created: AnyPgColumn) => {
      const [t, week] = await Promise.all([all(table), total(db.select({ n: count() }).from(table).where(gte(created, weekAgo)))]);
      return { total: t, week };
    };
    // Timestamps are stored in UTC; an admin reads the chart in Abu Dhabi days.
    const daily = (table: PgTable, created: AnyPgColumn) => {
      const day = sql<string>`to_char(${created} + interval '4 hours', 'YYYY-MM-DD')`;
      return db.select({ day, n: count() }).from(table).where(gte(created, new Date(Date.now() - (CHART_DAYS + 1) * 86_400_000))).groupBy(day);
    };

    const [pending, group, llh, accounts, business, eventsN, newsN, jobsN, infoN, galleryN, classifiedsN, groupDaily, llhDaily, recentGroup, recentLlh] = await Promise.all([
      getPending(db),
      withWeek(admGroupRegistrations, admGroupRegistrations.submittedAt),
      withWeek(llhRegistrations, llhRegistrations.createdAt),
      withWeek(members, members.createdAt),
      withWeek(businesses, businesses.createdAt),
      all(events),
      all(posts),
      all(jobs),
      all(infoArticles),
      all(galleryImages),
      all(classifieds),
      daily(admGroupRegistrations, admGroupRegistrations.submittedAt),
      daily(llhRegistrations, llhRegistrations.createdAt),
      db
        .select({ id: admGroupRegistrations.id, name: admGroupRegistrations.fullName, memberNo: admGroupRegistrations.memberNo, place: admGroupRegistrations.keralaLocation, status: admGroupRegistrations.status, at: admGroupRegistrations.submittedAt })
        .from(admGroupRegistrations)
        .orderBy(desc(admGroupRegistrations.submittedAt))
        .limit(RECENT),
      db
        .select({ id: llhRegistrations.id, name: llhRegistrations.fullName, memberNo: admGroupRegistrations.memberNo, place: llhRegistrations.keralaLocation, status: llhRegistrations.status, at: llhRegistrations.createdAt })
        .from(llhRegistrations)
        .leftJoin(admGroupRegistrations, eq(admGroupRegistrations.id, llhRegistrations.groupRegistrationId))
        .orderBy(desc(llhRegistrations.createdAt))
        .limit(RECENT),
    ]);

    const g = new Map(groupDaily.map((r) => [r.day, r.n]));
    const l = new Map(llhDaily.map((r) => [r.day, r.n]));
    const chart = Array.from({ length: CHART_DAYS }, (_, i) => {
      const day = new Date(Date.now() + 4 * 3_600_000 - (CHART_DAYS - 1 - i) * 86_400_000).toISOString().slice(0, 10);
      return { day, group: g.get(day) ?? 0, llh: l.get(day) ?? 0 };
    });

    return {
      pending,
      totals: { group, llh, accounts, business },
      content: { events: eventsN, news: newsN, jobs: jobsN, info: infoN, gallery: galleryN, classifieds: classifiedsN },
      chart,
      recentGroup,
      recentLlh,
    };
  }),
});
