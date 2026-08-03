import type { db as Db } from '@/server/db';
import { searchAnalyticsLog, type SearchAnalyticsEntity } from '@/server/db/schema';

// Algolia Search Engine (BLOCKERS.md #248) — the one shared helper
// every real search call site (search.advancedSearch, jobs.list,
// members.list, and search.suggest) writes through, so
// `search_analytics_log`'s "log every real search, including
// zero-result ones" contract (see that table's own schema comment) is
// enforced in exactly one place rather than re-implemented at each call
// site. Deliberately fire-and-forget-safe (never throws) — a logging
// failure must never break a real search response. `query` is trimmed
// server-side and capped defensively; an empty/whitespace-only query
// (e.g. a filter-only search with no free-text term) is still logged
// (as `null`) since the entity/resultCount/volume signal is still real
// and still useful for the trend chart, even without a query string to
// rank for "popular searches."
export async function logSearchAnalytics(
  db: typeof Db,
  entityType: SearchAnalyticsEntity,
  query: string | undefined | null,
  resultCount: number
): Promise<void> {
  try {
    const trimmed = query?.trim();
    await db.insert(searchAnalyticsLog).values({
      entityType,
      searchQuery: trimmed && trimmed.length > 0 ? trimmed.slice(0, 100) : null,
      resultCount,
    });
  } catch (err) {
    console.error('[search-analytics] logSearchAnalytics failed', err);
  }
}
