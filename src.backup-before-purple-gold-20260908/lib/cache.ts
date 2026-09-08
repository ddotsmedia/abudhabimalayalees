import { createHash } from 'node:crypto';
import { redis } from '@/lib/redis';

// Optimization Phase 3 — a plain helper function each target procedure's
// own body calls, not a response-hijacking tRPC middleware. tRPC has no
// officially-documented way for a middleware to skip `next()` and return
// a fabricated success value without relying on its internal (and
// version-fragile) middleware-result shape; a real production app
// shouldn't depend on that. The observability half of task 5 (logging
// hit/miss "via tRPC middleware") is still real middleware — see
// `cacheObservedProcedure` in trpc.ts — it just doesn't also try to
// short-circuit the response.

// Recursively sorts object keys so two logically-identical filter
// objects (e.g. `{category, area}` vs `{area, category}`) always hash to
// the same cache key, and drops `undefined` values (an omitted optional
// filter and one explicitly set to `undefined` must hash identically —
// both mean "no filter").
function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(',')}}`;
}

export function hashInput(input: unknown): string {
  return createHash('sha256').update(stableStringify(input ?? {})).digest('hex').slice(0, 16);
}

async function recordCacheEvent(namespace: string, outcome: 'hit' | 'miss'): Promise<void> {
  await redis.hincrby(`cache:metrics:${namespace}`, outcome === 'hit' ? 'hits' : 'misses', 1);
}

export type CacheEventMarker = { outcome: 'hit' | 'miss' | null };

// Cache-aside: check Redis, compute-and-store on a miss. `namespace`
// (e.g. "classifieds:search") is a separate, coarser dimension than
// `key` (the full, hashed cache key) — metrics are kept per namespace,
// not per unique hashed key, since there are effectively unlimited
// distinct filter combinations but only a handful of real namespaces to
// watch a hit rate on (task 5's own "target 70%+ hit rate on search").
export async function getOrSetCache<T>(opts: {
  key: string;
  namespace: string;
  ttlSeconds: number;
  compute: () => Promise<T>;
  marker?: CacheEventMarker;
}): Promise<T> {
  const cached = await redis.get(opts.key);
  if (cached != null) {
    if (opts.marker) opts.marker.outcome = 'hit';
    await recordCacheEvent(opts.namespace, 'hit');
    return JSON.parse(cached) as T;
  }

  const data = await opts.compute();
  await redis.set(opts.key, JSON.stringify(data), 'EX', opts.ttlSeconds);
  if (opts.marker) opts.marker.outcome = 'miss';
  await recordCacheEvent(opts.namespace, 'miss');
  return data;
}

export async function getCacheStats(namespace: string): Promise<{ hits: number; misses: number; hitRate: number | null }> {
  const raw = await redis.hgetall(`cache:metrics:${namespace}`);
  const hits = Number(raw.hits ?? 0);
  const misses = Number(raw.misses ?? 0);
  const total = hits + misses;
  return { hits, misses, hitRate: total > 0 ? hits / total : null };
}

// Task 4's "flush relevant cache keys" — a coarse wildcard SCAN+DEL, not
// a precise per-changed-listing invalidation. Cache keys are opaque
// hashes of a filter combination (`classifieds:search:{hash}:{page}`),
// not decomposable back into "which area/category this affects" without
// storing a reverse index — for this app's realistic key volume (a
// small community site, not a high-cardinality product catalog), a full
// namespace flush on any listing write is simpler and cheap. SCAN (not
// KEYS) so this never blocks Redis on a large keyspace.
export async function invalidateCachePattern(pattern: string): Promise<number> {
  let cursor = '0';
  let deleted = 0;
  do {
    const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 200);
    cursor = nextCursor;
    if (keys.length > 0) deleted += await redis.del(...keys);
  } while (cursor !== '0');
  return deleted;
}
