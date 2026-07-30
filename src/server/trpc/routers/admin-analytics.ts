import { sql, count, gte } from 'drizzle-orm';
import { createTRPCRouter, adminProcedure } from '@/server/trpc/trpc';
import { user, businesses, jobs, memberViewLog, skillEndorsements, businessFavorites, transactions } from '@/server/db/schema';

// Admin Panel Upgrade — real growth/engagement analytics for
// /admin/analytics. Distinct from the existing `analytics` router
// (public classifieds price analytics) and from `admin.dashboardCounts`
// (lifetime totals only, no time series) — this is the first admin
// procedure set in this app to answer "how is X trending," not just
// "how many X exist right now."
export const adminAnalyticsRouter = createTRPCRouter({
  // 30-day daily new-user signups (real `user.createdAt`, not
  // `members.createdAt` — a member row can be admin-imported with no
  // real signup event, per Registration Phase 7.3, so it's not a
  // trustworthy growth signal).
  getUserGrowth: adminProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.execute<{ day: string; count: number }>(sql`
      select gs.day::date as day, coalesce(u.cnt, 0)::int as count
      from generate_series(current_date - interval '29 days', current_date, interval '1 day') as gs(day)
      left join (
        select date_trunc('day', ${user.createdAt})::date as day, count(*) as cnt
        from ${user}
        group by 1
      ) u on u.day = gs.day
      order by gs.day
    `);
    return rows.map((r) => ({ day: r.day, count: Number(r.count) }));
  }),

  // 30-day daily business registrations (any status — draft/pending
  // included, since "registrations" means "rows created," not "rows
  // live on the public directory").
  getBusinessRegistrations: adminProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.execute<{ day: string; count: number }>(sql`
      select gs.day::date as day, coalesce(b.cnt, 0)::int as count
      from generate_series(current_date - interval '29 days', current_date, interval '1 day') as gs(day)
      left join (
        select date_trunc('day', ${businesses.createdAt})::date as day, count(*) as cnt
        from ${businesses}
        group by 1
      ) b on b.day = gs.day
      order by gs.day
    `);
    return rows.map((r) => ({ day: r.day, count: Number(r.count) }));
  }),

  // 12-week weekly job postings.
  getJobPostings: adminProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.execute<{ week: string; count: number }>(sql`
      select gs.week::date as week, coalesce(j.cnt, 0)::int as count
      from generate_series(date_trunc('week', current_date) - interval '11 weeks', date_trunc('week', current_date), interval '1 week') as gs(week)
      left join (
        select date_trunc('week', ${jobs.createdAt})::date as week, count(*) as cnt
        from ${jobs}
        group by 1
      ) j on j.week = gs.week
      order by gs.week
    `);
    return rows.map((r) => ({ week: r.week, count: Number(r.count) }));
  }),

  // Engagement snapshot. "Connections" has no real backing feature in
  // this app (no follow/connection system exists anywhere, per
  // Registration Phase 7.4's own discovery-engine writeup) — business
  // favorites (an actual "I'm interested" signal) stands in for it
  // instead of reporting a fake number, and is labeled accordingly in
  // the UI rather than silently renamed "connections."
  getEngagementSummary: adminProcedure.query(async ({ ctx }) => {
    const since30d = new Date();
    since30d.setDate(since30d.getDate() - 30);

    const [[profileViews30d], [profileViewsTotal], [endorsementsTotal], [favoritesTotal]] = await Promise.all([
      ctx.db.select({ total: count() }).from(memberViewLog).where(gte(memberViewLog.viewedAt, since30d)),
      ctx.db.select({ total: count() }).from(memberViewLog),
      ctx.db.select({ total: count() }).from(skillEndorsements),
      ctx.db.select({ total: count() }).from(businessFavorites),
    ]);

    return {
      profileViewsLast30d: profileViews30d?.total ?? 0,
      profileViewsTotal: profileViewsTotal?.total ?? 0,
      skillEndorsementsTotal: endorsementsTotal?.total ?? 0,
      businessFavoritesTotal: favoritesTotal?.total ?? 0,
    };
  }),

  // "Revenue" per the brief, but this app has no subscription/payment
  // system of any kind — the only real money-shaped data anywhere is
  // Classifieds' own completed peer-to-peer sale transactions. Reported
  // honestly as marketplace transaction volume, not relabeled "revenue"
  // (this app earns nothing from these), same disclosed-limitation
  // posture as this router's "connections" substitution above.
  getMarketplaceVolume: adminProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.execute<{ day: string; count: number; volume: number }>(sql`
      select gs.day::date as day, coalesce(t.cnt, 0)::int as count, coalesce(t.vol, 0)::float as volume
      from generate_series(current_date - interval '29 days', current_date, interval '1 day') as gs(day)
      left join (
        select date_trunc('day', tx.completed_at)::date as day, count(*) as cnt, sum(c.price) as vol
        from ${transactions} tx
        inner join classifieds c on c.id = tx.listing_id
        where tx.status = 'completed'
        group by 1
      ) t on t.day = gs.day
      order by gs.day
    `);
    return rows.map((r) => ({ day: r.day, count: Number(r.count), volume: Number(r.volume) }));
  }),
});
