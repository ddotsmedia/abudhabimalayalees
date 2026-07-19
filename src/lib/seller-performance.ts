import { avg, count, eq, sql } from 'drizzle-orm';
import type { db as dbInstance } from '@/server/db';
import { classifieds, classifiedRatings, sellerPerformance, transactions } from '@/server/db/schema';

// A seller is "trusted" once their computed score clears this bar — an
// arbitrary but documented threshold (task 4's own "Trusted Seller
// 87/100" example clears it comfortably), not derived from any
// statistical distribution of real scores (there isn't one yet — no
// classifieds are currently active on this site, see BLOCKERS.md).
const TRUSTED_SCORE_THRESHOLD = 70;

// Task 3's own literal weights. They sum to 0.9, not 1.0 — the missing
// 0.1 is `response_time_bonus`, which this function always contributes
// as 0 (see the schema file's own comment: no messaging system exists
// anywhere in this app to measure a real response time from). The true
// achievable ceiling today is 90, not 100, until that changes. Not
// redistributed across the other three weights — task 3's numbers are
// literal and redistributing them would silently change what "40%
// rating weight" means.
const WEIGHTS = { avgRating: 0.4, completionRate: 0.3, repeatBuyers: 0.2, responseTime: 0.1 } as const;

export type SellerPerformanceBreakdown = {
  sellerId: string;
  avgRating: number;
  totalRatings: number;
  completionRate: number;
  totalSales: number;
  repeatBuyerCount: number;
  responseTimeHours: number | null;
  score: number;
  isTrusted: boolean;
  maxAchievableScore: number;
};

export function zeroSellerPerformance(sellerId: string): SellerPerformanceBreakdown {
  return {
    sellerId,
    avgRating: 0,
    totalRatings: 0,
    completionRate: 0,
    totalSales: 0,
    repeatBuyerCount: 0,
    responseTimeHours: null,
    score: 0,
    isTrusted: false,
    maxAchievableScore: 90,
  };
}

// Recomputes a seller's performance row from live data and upserts it —
// called after the two mutations that actually change these signals
// (classifieds.addRating, classifieds.markSold), not on a nightly cron:
// this app has no cron/repeatable-job infrastructure at all (BullMQ is
// only ever used event-triggered, per Registration Phase 8.5), so
// recomputing on write avoids standing up new scheduling infra for one
// feature. Idempotent and side-effect-free beyond the upsert itself, so
// it's also safe to call manually (see classifieds.updateSellerPerformance).
export async function recomputeSellerPerformance(
  db: typeof dbInstance,
  sellerId: string
): Promise<SellerPerformanceBreakdown> {
  // Classifieds Phase 9.2 — left-joined to `transactions` (at most one
  // per listing) so completionRate reflects real transaction outcomes,
  // not just raw `classifieds.status`. A sold listing with no
  // transaction row at all (no in-app conversation existed to resolve a
  // buyer from — see classifieds.markSold) still counts as a completed
  // sale here; one whose transaction was later disputed/cancelled does
  // not, even though the listing itself stays 'sold' forever (no
  // "un-sell" action exists). `totalSales` stays the raw sold count
  // (task 3's own separate field, unaffected by dispute status) —
  // completionRate is the only metric this phase changes.
  const [totals] = await db
    .select({
      sold: sql<number>`count(*) filter (where ${classifieds.status} = 'sold')`,
      expired: sql<number>`count(*) filter (where ${classifieds.status} = 'expired')`,
      completedSales: sql<number>`count(*) filter (where ${classifieds.status} = 'sold' and (${transactions.status} is null or ${transactions.status} = 'completed'))`,
      disputedOrCancelledSales: sql<number>`count(*) filter (where ${classifieds.status} = 'sold' and ${transactions.status} in ('disputed', 'cancelled'))`,
    })
    .from(classifieds)
    .leftJoin(transactions, eq(transactions.listingId, classifieds.id))
    .where(eq(classifieds.posterId, sellerId));

  const [ratingAgg] = await db
    .select({ average: avg(classifiedRatings.rating), count: count() })
    .from(classifiedRatings)
    .innerJoin(classifieds, eq(classifieds.id, classifiedRatings.listingId))
    .where(eq(classifieds.posterId, sellerId));

  // A "repeat buyer" here means a reviewer who has rated 2+ of this
  // seller's distinct listings — the closest real signal available,
  // since this schema has no actual purchase/order record independent
  // of a rating (see BLOCKERS.md). Grouped in the DB, filtered in JS —
  // simpler than a HAVING clause via the query builder and this list is
  // bounded by a seller's real review count, not a hot path.
  const perReviewer = await db
    .select({
      reviewerId: classifiedRatings.reviewerId,
      distinctListings: sql<number>`count(distinct ${classifiedRatings.listingId})`,
    })
    .from(classifiedRatings)
    .innerJoin(classifieds, eq(classifieds.id, classifiedRatings.listingId))
    .where(eq(classifieds.posterId, sellerId))
    .groupBy(classifiedRatings.reviewerId);
  const repeatBuyerCount = perReviewer.filter((r) => Number(r.distinctListings) >= 2).length;

  const soldCount = Number(totals?.sold ?? 0);
  const expiredCount = Number(totals?.expired ?? 0);
  const completedSalesCount = Number(totals?.completedSales ?? 0);
  const disputedOrCancelledCount = Number(totals?.disputedOrCancelledSales ?? 0);
  const concludedCount = completedSalesCount + disputedOrCancelledCount + expiredCount;
  const avgRating = ratingAgg?.average != null ? Number(ratingAgg.average) : 0;
  const totalRatings = ratingAgg?.count ?? 0;
  // No concluded listings yet (brand new seller, or every listing still
  // active) — 0, not a neutral default, since there's genuinely no track
  // record to credit yet.
  const completionRate = concludedCount > 0 ? (completedSalesCount / concludedCount) * 100 : 0;
  // Clamped at 100 — a reviewer can rate any listing regardless of its
  // sold status, so repeatBuyerCount isn't strictly bounded by
  // totalSales the way the brief's literal ratio assumes.
  const repeatBuyerPct = soldCount > 0 ? Math.min(100, (repeatBuyerCount / soldCount) * 100) : 0;
  const normalizedAvgRating = totalRatings > 0 ? (avgRating / 5) * 100 : 0;

  const score = Math.round(
    normalizedAvgRating * WEIGHTS.avgRating +
      completionRate * WEIGHTS.completionRate +
      repeatBuyerPct * WEIGHTS.repeatBuyers
    // + responseTimeBonus * WEIGHTS.responseTime — always 0, see module comment.
  );
  const isTrusted = score >= TRUSTED_SCORE_THRESHOLD;

  await db
    .insert(sellerPerformance)
    .values({
      sellerId,
      avgRating,
      totalRatings,
      completionRate,
      totalSales: soldCount,
      repeatBuyerCount,
      responseTimeHours: null,
      score,
      isTrusted,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: sellerPerformance.sellerId,
      set: { avgRating, totalRatings, completionRate, totalSales: soldCount, repeatBuyerCount, score, isTrusted, updatedAt: new Date() },
    });

  return {
    sellerId,
    avgRating,
    totalRatings,
    completionRate,
    totalSales: soldCount,
    repeatBuyerCount,
    responseTimeHours: null,
    score,
    isTrusted,
    maxAchievableScore: 90,
  };
}
