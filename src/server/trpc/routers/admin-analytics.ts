import { sql, count, gte, and, desc, ne } from 'drizzle-orm';
import { z } from 'zod';
import { createTRPCRouter, adminProcedure } from '@/server/trpc/trpc';
import { user, businesses, jobs, members, memberViewLog, profileViews, skillEndorsements, businessFavorites, businessReviews, jobApplicationClicks, transactions, pageViews, visitorDays } from '@/server/db/schema';
import { UAE_AREA_VALUES, UAE_EMIRATE_VALUES, BUSINESS_CATEGORY_VALUES } from '@/server/db/schema/enums';

// Admin Panel Upgrade — real growth/engagement analytics for
// /admin/analytics. Distinct from the existing `analytics` router
// (public classifieds price analytics) and from `admin.dashboardCounts`
// (lifetime totals only, no time series) — this is the first admin
// procedure set in this app to answer "how is X trending," not just
// "how many X exist right now."
export const adminAnalyticsRouter = createTRPCRouter({
  /** Our own cookie-free visit counts, for today or the last 7 or 30 days (UAE days). */
  getVisitors: adminProcedure.input(z.object({ days: z.union([z.literal(1), z.literal(7), z.literal(30)]) })).query(async ({ ctx, input }) => {
    const since = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(new Date(Date.now() - (input.days - 1) * 86_400_000));
    const views = sql<number>`coalesce(sum(${pageViews.views}), 0)::int`;
    const recent = gte(pageViews.day, since);
    const [[total], [people], pages, sources] = await Promise.all([
      ctx.db.select({ n: views }).from(pageViews).where(recent),
      ctx.db.select({ n: count() }).from(visitorDays).where(gte(visitorDays.day, since)),
      ctx.db.select({ path: pageViews.path, n: views }).from(pageViews).where(recent).groupBy(pageViews.path).orderBy(desc(views)).limit(12),
      ctx.db.select({ source: pageViews.source, n: views }).from(pageViews).where(and(recent, ne(pageViews.source, 'inside'))).groupBy(pageViews.source).orderBy(desc(views)),
    ]);
    return { views: total.n, visitors: people.n, pages, sources };
  }),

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

  // Current vs. previous 30-day marketplace volume — a real
  // period-over-period comparison to drive the analytics dashboard's
  // gauge widget. No fabricated "target MRR" exists anywhere in this
  // app (see getMarketplaceVolume above), so "how does this month
  // compare to last month" is the only honest gauge signal available.
  getMarketplaceVolumeComparison: adminProcedure.query(async ({ ctx }) => {
    const [row] = await ctx.db.execute<{ current_volume: number; previous_volume: number }>(sql`
      select
        coalesce(sum(c.price) filter (where tx.completed_at >= current_date - interval '30 days'), 0)::float as current_volume,
        coalesce(sum(c.price) filter (where tx.completed_at >= current_date - interval '60 days' and tx.completed_at < current_date - interval '30 days'), 0)::float as previous_volume
      from ${transactions} tx
      inner join classifieds c on c.id = tx.listing_id
      where tx.status = 'completed' and tx.completed_at >= current_date - interval '60 days'
    `);
    return {
      currentVolume: Number(row?.current_volume ?? 0),
      previousVolume: Number(row?.previous_volume ?? 0),
    };
  }),

  // Member Distribution by Area — `members.uaeArea` is a closed enum of
  // Abu Dhabi sub-districts (Abu Dhabi City/Al Ain/Musaffah/etc), NOT a
  // multi-emirate breakdown (see enums.ts's own comment on
  // `uaeAreaEnum`) — this app's members are overwhelmingly Abu-Dhabi
  // based by design (its own name), so "by emirate" would misrepresent
  // what this column actually captures. A member with no area set folds
  // into "Not set" rather than being silently dropped.
  getMemberAreaDistribution: adminProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({ uaeArea: members.uaeArea, total: count() })
      .from(members)
      .groupBy(members.uaeArea);

    const countByArea = new Map(rows.map((r) => [r.uaeArea, r.total]));
    const notSet = countByArea.get(null) ?? 0;
    const result = UAE_AREA_VALUES.map((area) => ({ area, count: countByArea.get(area) ?? 0 }));
    return notSet > 0 ? [...result, { area: 'Not set', count: notSet }] : result;
  }),

  // Business Distribution by Emirate — admin-scoped counterpart to the
  // existing public `analytics.getBusinessesByEmirate` (which only
  // counts `status: 'published'` businesses, the correct scope for the
  // public directory's own filter buttons). Admin needs the full
  // picture including draft/pending businesses, same "any status"
  // reasoning as `getBusinessRegistrations` above.
  getBusinessEmirateDistribution: adminProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.execute<{ emirate_lower: string; total: number }>(sql`
      select lower(${businesses.emirate}) as emirate_lower, count(*)::int as total
      from ${businesses}
      group by 1
    `);
    const countByLower = new Map(rows.map((r) => [r.emirate_lower, Number(r.total)]));
    const canonicalLower = new Set(UAE_EMIRATE_VALUES.map((e) => e.toLowerCase()));
    const otherCount = rows.filter((r) => !canonicalLower.has(r.emirate_lower)).reduce((sum, r) => sum + Number(r.total), 0);
    const result = UAE_EMIRATE_VALUES.map((emirate) => ({ emirate, count: countByLower.get(emirate.toLowerCase()) ?? 0 }));
    return otherCount > 0 ? [...result, { emirate: 'Other', count: otherCount }] : result;
  }),

  // Category Breakdown — business count (published only, matching the
  // public directory's own visibility scope), average approved-review
  // rating, and approved-review count per business category. Backs the
  // dashboard's bubble/scatter chart (count × rating, sized by review
  // volume). Categories with zero published businesses are omitted
  // rather than plotted as an empty bubble at the origin.
  getCategoryBreakdown: adminProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.execute<{ category: string; business_count: number; avg_rating: number | null; review_count: number }>(sql`
      select
        b.category::text as category,
        count(distinct b.id)::int as business_count,
        avg(r.rating) filter (where r.moderation_status = 'approved')::float as avg_rating,
        count(r.id) filter (where r.moderation_status = 'approved')::int as review_count
      from ${businesses} b
      left join ${businessReviews} r on r.business_id = b.id
      where b.status = 'published'
      group by b.category
      having count(distinct b.id) > 0
      order by count(distinct b.id) desc
    `);
    return rows
      .filter((r) => BUSINESS_CATEGORY_VALUES.includes(r.category as (typeof BUSINESS_CATEGORY_VALUES)[number]))
      .map((r) => ({
        category: r.category,
        businessCount: Number(r.business_count),
        avgRating: r.avg_rating != null ? Math.round(Number(r.avg_rating) * 10) / 10 : 0,
        reviewCount: Number(r.review_count),
      }));
  }),

  // Conversion Funnel: Signup -> Email Verified -> Profile Complete (>=50%,
  // the same threshold Registration Phase 4.3's own "account activation"
  // gate already uses) -> First Activity. "First activity" is a real,
  // honest signal built from every genuine engagement event this app
  // has that the member themselves *authored* (a profile view they
  // paid someone else, an endorsement they gave, a business they
  // favorited, a job they clicked apply on, or a review they wrote) --
  // deliberately `profileViews.viewerMemberId` (an acting-member
  // signal), not `memberViewLog` (a passive "was viewed" counter with
  // no viewer identity at all) -- not a fabricated "logged in" event
  // this schema has no timestamp for.
  getConversionFunnel: adminProcedure.query(async ({ ctx }) => {
    const [row] = await ctx.db.execute<{
      signups: number;
      email_verified: number;
      profile_complete: number;
      first_activity: number;
    }>(sql`
      select
        count(*)::int as signups,
        count(*) filter (where u.email_verified)::int as email_verified,
        count(*) filter (where u.email_verified and m.profile_completeness_score >= 50)::int as profile_complete,
        count(*) filter (
          where u.email_verified and m.profile_completeness_score >= 50 and (
            exists (select 1 from ${profileViews} pv where pv.viewer_member_id = m.id)
            or exists (select 1 from ${skillEndorsements} se where se.endorser_member_id = m.id)
            or exists (select 1 from ${businessFavorites} bf where bf.user_id = u.id)
            or exists (select 1 from ${jobApplicationClicks} jac where jac.member_id = m.id)
            or exists (select 1 from ${businessReviews} br where br.reviewer_id = u.id)
          )
        )::int as first_activity
      from ${user} u
      left join ${members} m on m.user_id = u.id
    `);
    return {
      signups: Number(row?.signups ?? 0),
      emailVerified: Number(row?.email_verified ?? 0),
      profileComplete: Number(row?.profile_complete ?? 0),
      firstActivity: Number(row?.first_activity ?? 0),
    };
  }),
});
