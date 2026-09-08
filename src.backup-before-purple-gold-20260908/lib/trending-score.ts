import { and, eq, gte, lt, asc } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { businesses, businessViewSnapshots } from '@/server/db/schema';

// Wider than the 24h window itself -- this hourly job can run a little
// early/late, and the snapshot lookup below wants the earliest row
// still inside "roughly a day ago," not an exact-to-the-second match.
const LOOKBACK_MS = 25 * 60 * 60 * 1000;
// Kept beyond the 25h lookback so a single missed hourly run doesn't
// lose the baseline snapshot it would have needed.
const PRUNE_MS = 48 * 60 * 60 * 1000;

// Advanced Business Directory Listing Page, deferred-items follow-up —
// the hourly job itself. For each business: the baseline is the oldest
// snapshot still inside the trailing ~25h window (or none, for a
// business seeing its first run) -- `trendingScore` is real views
// gained since then, floored at 0 (views never decreases, so this is
// never negative in practice, but a floor guards against a snapshot
// somehow landing after `views` was reset by another process). Same
// "plain sequential loop, no batching" posture as
// recomputeAllReviewBadges -- this app's real business count is small.
export async function recomputeTrendingScores(dbClient: typeof Db): Promise<{ businessesProcessed: number }> {
  const now = new Date();
  const rows = await dbClient.select({ id: businesses.id, views: businesses.views }).from(businesses);

  for (const row of rows) {
    const [baseline] = await dbClient
      .select({ views: businessViewSnapshots.views })
      .from(businessViewSnapshots)
      .where(and(eq(businessViewSnapshots.businessId, row.id), gte(businessViewSnapshots.capturedAt, new Date(now.getTime() - LOOKBACK_MS))))
      .orderBy(asc(businessViewSnapshots.capturedAt))
      .limit(1);

    // No baseline yet -> 0 (a brand-new business/first-ever run has
    // nothing to compare against, so it isn't "trending" on day one);
    // baseline present -> views gained since then.
    const score = baseline ? Math.max(0, row.views - baseline.views) : 0;

    await dbClient.update(businesses).set({ trendingScore: score }).where(eq(businesses.id, row.id));
    await dbClient.insert(businessViewSnapshots).values({ businessId: row.id, views: row.views, capturedAt: now });
    await dbClient.delete(businessViewSnapshots).where(and(eq(businessViewSnapshots.businessId, row.id), lt(businessViewSnapshots.capturedAt, new Date(now.getTime() - PRUNE_MS))));
  }

  return { businessesProcessed: rows.length };
}
