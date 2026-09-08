import { z } from 'zod';
import { and, eq, gte, isNotNull, sql } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure } from '@/server/trpc/trpc';
import { businesses, classifieds, priceHistory } from '@/server/db/schema';
import { CLASSIFIED_CATEGORY_VALUES, UAE_AREA_VALUES, UAE_EMIRATE_VALUES } from '@/server/db/schema/enums';

// Task's own literal example ("100-200 AED bucket = 12 listings") — a
// fixed 100 AED bin width, not a dynamically-sized one.
const BASE_BIN_WIDTH = 100;
// A single high-priced outlier (e.g. one AED 50,000 listing among a
// cluster of AED 100 ones) shouldn't stretch the chart into hundreds of
// mostly-empty bars — the bin width widens (in BASE_BIN_WIDTH multiples)
// just enough to keep the bar count sane.
const MAX_BINS = 30;

const notExpired = gte(classifieds.expiresAt, new Date());

function median(sortedAsc: number[]): number | null {
  if (sortedAsc.length === 0) return null;
  const mid = Math.floor(sortedAsc.length / 2);
  return sortedAsc.length % 2 === 0 ? (sortedAsc[mid - 1] + sortedAsc[mid]) / 2 : sortedAsc[mid];
}

// Classifieds Phase 8.3 — market trend visualization. Both procedures
// are public and return only aggregate numbers (bins/medians/averages) —
// no posterId, no contact info, nothing seller-identifying — task 5's
// "public, anonymized" is true by construction, not an access-control
// check bolted on afterward.
export const analyticsRouter = createTRPCRouter({
  // Reads *current* prices on active, not-yet-expired listings — a
  // distribution of what's for sale right now, not a history. (The new
  // `price_history` table backs getPriceTrend below instead.)
  getPriceHeatmap: publicProcedure
    .input(
      z.object({
        category: z.enum(CLASSIFIED_CATEGORY_VALUES).optional(),
        uaeArea: z.enum(UAE_AREA_VALUES).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [eq(classifieds.status, 'active'), notExpired, isNotNull(classifieds.price)];
      if (input.category) conditions.push(eq(classifieds.category, input.category));
      if (input.uaeArea) conditions.push(eq(classifieds.uaeArea, input.uaeArea));

      const rows = await ctx.db
        .select({ price: classifieds.price })
        .from(classifieds)
        .where(and(...conditions));
      const prices = rows.map((r) => r.price as number).sort((a, b) => a - b);

      if (prices.length === 0) {
        return { bins: [], median: null, min: null, max: null, totalListings: 0, binWidth: BASE_BIN_WIDTH };
      }

      const min = prices[0];
      const max = prices[prices.length - 1];
      const rawBinCount = Math.floor(max / BASE_BIN_WIDTH) + 1;
      const binWidth = rawBinCount > MAX_BINS ? Math.ceil(rawBinCount / MAX_BINS) * BASE_BIN_WIDTH : BASE_BIN_WIDTH;

      const counts = new Map<number, number>();
      for (const price of prices) {
        const bucketStart = Math.floor(price / binWidth) * binWidth;
        counts.set(bucketStart, (counts.get(bucketStart) ?? 0) + 1);
      }

      // `frequency` and `listingCount` are the same count, kept as two
      // field names per the brief's own literal { price_point, frequency,
      // listing_count } shape — see BLOCKERS.md.
      const bins = Array.from(counts.entries())
        .sort(([a], [b]) => a - b)
        .map(([bucketStart, listingCount]) => ({
          pricePoint: `${bucketStart}-${bucketStart + binWidth}`,
          frequency: listingCount,
          listingCount,
        }));

      return { bins, median: median(prices), min, max, totalListings: prices.length, binWidth };
    }),

  // Task 4 (explicitly optional/skippable) — weekly average price from
  // `price_history`, joined back to `classifieds` for the same
  // category/area filter as the heatmap above. Returns null (not an
  // empty array) when there's under 30 days of real span between the
  // oldest and newest snapshot in scope — task 4's own literal "if 30+
  // days history" condition, checked against real data rather than
  // just "if any rows exist."
  getPriceTrend: publicProcedure
    .input(
      z.object({
        category: z.enum(CLASSIFIED_CATEGORY_VALUES).optional(),
        uaeArea: z.enum(UAE_AREA_VALUES).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [isNotNull(priceHistory.priceSnapshot)];
      if (input.category) conditions.push(eq(classifieds.category, input.category));
      if (input.uaeArea) conditions.push(eq(classifieds.uaeArea, input.uaeArea));

      const rows = await ctx.db
        .select({ recordedAt: priceHistory.recordedAt, priceSnapshot: priceHistory.priceSnapshot })
        .from(priceHistory)
        .innerJoin(classifieds, eq(classifieds.id, priceHistory.classifiedId))
        .where(and(...conditions));

      if (rows.length === 0) return { points: [], spanDays: 0 };

      const oldest = Math.min(...rows.map((r) => r.recordedAt.getTime()));
      const newest = Math.max(...rows.map((r) => r.recordedAt.getTime()));
      const spanDays = (newest - oldest) / (1000 * 60 * 60 * 24);
      if (spanDays < 30) return { points: [], spanDays };

      // ISO week (Monday-start) bucketing — ctx.db.execute's raw sql,
      // same escape-hatch precedent as classifieds.getSellerAnalytics'
      // own generate_series query, since there's no query-builder
      // equivalent to date_trunc('week', ...) in Drizzle either.
      const weekly = await ctx.db.execute<{ week: string; avg_price: number }>(sql`
        select
          date_trunc('week', ${priceHistory.recordedAt})::date as week,
          avg(${priceHistory.priceSnapshot})::float as avg_price
        from ${priceHistory}
        inner join ${classifieds} on ${classifieds.id} = ${priceHistory.classifiedId}
        where ${and(...conditions)}
        group by 1
        order by 1
      `);

      return {
        points: weekly.map((w) => ({ week: w.week, avgPrice: Number(w.avg_price) })),
        spanDays: Math.round(spanDays),
      };
    }),

  // Business Directory Phase 10.1 task 2 -- "analytics.getBusinessesByEmirate
  // (public, counts per emirate)." `businesses.emirate` is free text
  // (see enums.ts's own UAE_EMIRATE_VALUES comment), so this groups by
  // `lower(emirate)` and maps each group back onto the 7 canonical
  // emirates case-insensitively -- returning all 7 in canonical order
  // with a real 0 for any emirate with no published businesses yet,
  // rather than only the emirates that happen to have rows (the
  // directory's own emirate-selector buttons need a stable, complete
  // list to render every button with a count). Any published business
  // whose free-text `emirate` doesn't match one of the 7 canonical
  // spellings at all (a stray legacy value) is folded into a trailing
  // "Other" bucket instead of being silently dropped -- only included
  // when it has at least one real row.
  getBusinessesByEmirate: publicProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.execute<{ emirate_lower: string; total: number }>(sql`
      select lower(${businesses.emirate}) as emirate_lower, count(*)::int as total
      from ${businesses}
      where ${eq(businesses.status, 'published')}
      group by 1
    `);

    const countByLower = new Map(rows.map((r) => [r.emirate_lower, Number(r.total)]));
    const canonicalLower = new Set(UAE_EMIRATE_VALUES.map((e) => e.toLowerCase()));
    const otherCount = rows
      .filter((r) => !canonicalLower.has(r.emirate_lower))
      .reduce((sum, r) => sum + Number(r.total), 0);

    const result = UAE_EMIRATE_VALUES.map((emirate) => ({
      emirate,
      count: countByLower.get(emirate.toLowerCase()) ?? 0,
    }));

    return otherCount > 0 ? [...result, { emirate: 'Other', count: otherCount }] : result;
  }),
});
