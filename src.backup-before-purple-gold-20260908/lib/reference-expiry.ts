import { and, eq, lt } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { referenceRequests } from '@/server/db/schema';

// Advanced Security Phase 4, re-prompted — Feature 3's 30-day request
// window. Only 'pending' rows past expiresAt are touched (a 'submitted'
// or already-'expired' row has nothing to expire) — same
// only-touch-what's-actually-stale posture as verification-expiry.ts.
export async function expireStaleReferenceRequests(db: typeof Db): Promise<{ expired: number }> {
  const now = new Date();
  const result = await db
    .update(referenceRequests)
    .set({ status: 'expired' })
    .where(and(eq(referenceRequests.status, 'pending'), lt(referenceRequests.expiresAt, now)))
    .returning({ id: referenceRequests.id });
  return { expired: result.length };
}
