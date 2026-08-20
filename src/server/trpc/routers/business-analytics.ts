import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, count, desc, eq, gte, sql } from 'drizzle-orm';
import { createTRPCRouter, protectedProcedure } from '@/server/trpc/trpc';
import { businesses, businessProfileViews, inquiries, businessFavorites } from '@/server/db/schema';
import { INQUIRY_OUTCOME_VALUES } from '@/server/db/schema/enums';

const DAYS_INPUT = z.object({ businessId: z.string().uuid(), days: z.number().int().min(7).max(90).default(30) });

// FEATURE: Business Analytics Dashboard — owner-facing (mirrors
// admin-analytics.ts's own zero-filled generate_series pattern for the
// two daily-trend queries below, same real "no gap in the chart just
// because a day had zero events" reasoning). See business-profile-
// views.ts / enums.ts's INQUIRY_OUTCOME_VALUES comments for why this
// reuses/extends real existing signals (views counter, inquiries.source,
// business_favorites) instead of the literal brief's from-scratch
// profile_interactions/inquiry_tracking/lead_conversion_tracking
// tables.
async function assertOwnerOrAdmin(ctx: { db: typeof import('@/server/db').db; userId: string; session: { user: { role: string } } }, businessId: string) {
  const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, businessId)).limit(1);
  if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
  if (ctx.session.user.role !== 'admin' && business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN' });
}

export const businessAnalyticsRouter = createTRPCRouter({
  getSummary: protectedProcedure.input(DAYS_INPUT).query(async ({ ctx, input }) => {
    await assertOwnerOrAdmin(ctx, input.businessId);
    const since = new Date(Date.now() - input.days * 24 * 60 * 60 * 1000);

    const [[viewsRow], [inquiriesRow], [wonRow], [savesRow]] = await Promise.all([
      ctx.db.select({ total: count() }).from(businessProfileViews).where(and(eq(businessProfileViews.businessId, input.businessId), gte(businessProfileViews.viewedAt, since))),
      ctx.db.select({ total: count() }).from(inquiries).where(and(eq(inquiries.businessId, input.businessId), gte(inquiries.createdAt, since))),
      ctx.db.select({ total: count() }).from(inquiries).where(and(eq(inquiries.businessId, input.businessId), eq(inquiries.outcome, 'won'), gte(inquiries.createdAt, since))),
      ctx.db.select({ total: count() }).from(businessFavorites).where(eq(businessFavorites.businessId, input.businessId)),
    ]);

    const views = Number(viewsRow?.total ?? 0);
    const inquiryTotal = Number(inquiriesRow?.total ?? 0);
    const won = Number(wonRow?.total ?? 0);

    return {
      views,
      inquiries: inquiryTotal,
      won,
      saves: Number(savesRow?.total ?? 0),
      inquiryRate: views > 0 ? Number(((inquiryTotal / views) * 100).toFixed(1)) : 0,
      conversionRate: inquiryTotal > 0 ? Number(((won / inquiryTotal) * 100).toFixed(1)) : 0,
    };
  }),

  getDailyViews: protectedProcedure.input(DAYS_INPUT).query(async ({ ctx, input }) => {
    await assertOwnerOrAdmin(ctx, input.businessId);
    const rows = await ctx.db.execute<{ day: string; count: number }>(sql`
      select gs.day::date as day, coalesce(v.cnt, 0)::int as count
      from generate_series(current_date - ${input.days - 1}::int * interval '1 day', current_date, interval '1 day') as gs(day)
      left join (
        select date_trunc('day', ${businessProfileViews.viewedAt})::date as day, count(*) as cnt
        from ${businessProfileViews}
        where ${businessProfileViews.businessId} = ${input.businessId}
        group by 1
      ) v on v.day = gs.day
      order by gs.day
    `);
    return rows.map((r) => ({ day: r.day, count: Number(r.count) }));
  }),

  getDailyInquiries: protectedProcedure.input(DAYS_INPUT).query(async ({ ctx, input }) => {
    await assertOwnerOrAdmin(ctx, input.businessId);
    const rows = await ctx.db.execute<{ day: string; count: number }>(sql`
      select gs.day::date as day, coalesce(i.cnt, 0)::int as count
      from generate_series(current_date - ${input.days - 1}::int * interval '1 day', current_date, interval '1 day') as gs(day)
      left join (
        select date_trunc('day', ${inquiries.createdAt})::date as day, count(*) as cnt
        from ${inquiries}
        where ${inquiries.businessId} = ${input.businessId}
        group by 1
      ) i on i.day = gs.day
      order by gs.day
    `);
    return rows.map((r) => ({ day: r.day, count: Number(r.count) }));
  }),

  getSourceBreakdown: protectedProcedure.input(DAYS_INPUT).query(async ({ ctx, input }) => {
    await assertOwnerOrAdmin(ctx, input.businessId);
    const since = new Date(Date.now() - input.days * 24 * 60 * 60 * 1000);
    const rows = await ctx.db
      .select({ source: inquiries.source, total: count() })
      .from(inquiries)
      .where(and(eq(inquiries.businessId, input.businessId), gte(inquiries.createdAt, since)))
      .groupBy(inquiries.source);
    return rows.map((r) => ({ source: r.source, count: Number(r.total) }));
  }),

  // Recent inquiries with their outcome, for the dashboard's compact
  // conversion widget — the full paginated inbox stays
  // inquiries.getInquiries (BusinessInquiriesManager), unchanged.
  getRecentInquiries: protectedProcedure.input(z.object({ businessId: z.string().uuid(), limit: z.number().int().min(1).max(20).default(10) })).query(async ({ ctx, input }) => {
    await assertOwnerOrAdmin(ctx, input.businessId);
    return ctx.db
      .select({ id: inquiries.id, name: inquiries.name, createdAt: inquiries.createdAt, source: inquiries.source, outcome: inquiries.outcome })
      .from(inquiries)
      .where(eq(inquiries.businessId, input.businessId))
      .orderBy(desc(inquiries.createdAt))
      .limit(input.limit);
  }),

  setInquiryOutcome: protectedProcedure
    .input(z.object({ inquiryId: z.string().uuid(), outcome: z.enum(INQUIRY_OUTCOME_VALUES) }))
    .mutation(async ({ ctx, input }) => {
      const [inquiry] = await ctx.db.select({ businessId: inquiries.businessId }).from(inquiries).where(eq(inquiries.id, input.inquiryId)).limit(1);
      if (!inquiry) throw new TRPCError({ code: 'NOT_FOUND', message: 'Inquiry not found' });
      await assertOwnerOrAdmin(ctx, inquiry.businessId);
      await ctx.db.update(inquiries).set({ outcome: input.outcome }).where(eq(inquiries.id, input.inquiryId));
      return { success: true };
    }),
});
