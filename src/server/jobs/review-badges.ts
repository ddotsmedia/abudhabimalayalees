import { and, eq, lt, sql } from 'drizzle-orm';
import { db } from '@/server/db';
import { businesses, businessReviews, type ReviewBadge, type ReviewBadgeType } from '@/server/db/schema';

const TOP_RATED_MIN_AVG = 4.5;
const TOP_RATED_MIN_REVIEWS = 10;
const MOST_REVIEWED_MIN = 50;
const RISING_STAR_MIN_DELTA = 1;
const RISING_STAR_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

async function ratingAggregate(businessId: string, createdBefore?: Date) {
  const conditions = [eq(businessReviews.businessId, businessId), eq(businessReviews.moderationStatus, 'approved')];
  if (createdBefore) conditions.push(lt(businessReviews.createdAt, createdBefore));

  const [row] = await db
    .select({ avgRating: sql<number | null>`avg(${businessReviews.rating})`, reviewCount: sql<number>`count(*)` })
    .from(businessReviews)
    .where(and(...conditions));

  return { avgRating: row?.avgRating != null ? Number(row.avgRating) : null, reviewCount: Number(row?.reviewCount ?? 0) };
}

// Business Directory Phase 1.3 task 2(c) — "rose 1+ points in last 30
// days" is read literally as a true historical comparison (today's
// average vs. what the average *was* 30 days ago), not "average of only
// this month's reviews" (a different, noisier number that conflates
// recent-review quality with the business's overall standing). No new
// snapshot table is needed for this: `business_reviews.createdAt`
// already lets today's job reconstruct the historical average exactly
// as it stood then, by re-aggregating only the reviews that already
// existed at that point. A business with no reviews at all 30+ days ago
// has no defined baseline to have "risen" from, so it never qualifies —
// not a bug, there's nothing to compare against.
async function computeBadgesForBusiness(businessId: string, existingBadges: ReviewBadge[]): Promise<ReviewBadge[]> {
  const now = new Date();
  const nowIso = now.toISOString();
  const [current, historical] = await Promise.all([
    ratingAggregate(businessId),
    ratingAggregate(businessId, new Date(now.getTime() - RISING_STAR_WINDOW_MS)),
  ]);

  const qualifies: Record<ReviewBadgeType, boolean> = {
    top_rated: (current.avgRating ?? 0) >= TOP_RATED_MIN_AVG && current.reviewCount >= TOP_RATED_MIN_REVIEWS,
    most_reviewed: current.reviewCount > MOST_REVIEWED_MIN,
    rising_star: historical.avgRating != null && current.avgRating != null && current.avgRating - historical.avgRating >= RISING_STAR_MIN_DELTA,
  };

  const badges: ReviewBadge[] = [];
  for (const type of ['top_rated', 'most_reviewed', 'rising_star'] as const) {
    if (!qualifies[type]) continue;
    const prior = existingBadges.find((b) => b.type === type);
    badges.push({ type, achievedAt: prior?.achievedAt ?? nowIso });
  }
  return badges;
}

// The nightly job itself — iterates every business regardless of
// status (badges are a property of the business's own review history,
// not gated on whether it's currently published; display-time
// filtering already happens at the read layer). This app's real scale
// (per every phase since Classifieds 8.1: usually a handful of active
// rows) makes a plain sequential loop fine — no batching needed.
export async function recomputeAllReviewBadges(): Promise<{ businessesProcessed: number; changed: number }> {
  const rows = await db.select({ id: businesses.id, reviewBadges: businesses.reviewBadges }).from(businesses);

  let changed = 0;
  for (const row of rows) {
    const nextBadges = await computeBadgesForBusiness(row.id, row.reviewBadges);
    const sameLength = nextBadges.length === row.reviewBadges.length;
    const unchanged = sameLength && nextBadges.every((b) => row.reviewBadges.some((e) => e.type === b.type && e.achievedAt === b.achievedAt));
    if (unchanged) continue;

    await db.update(businesses).set({ reviewBadges: nextBadges }).where(eq(businesses.id, row.id));
    changed++;
  }

  return { businessesProcessed: rows.length, changed };
}
