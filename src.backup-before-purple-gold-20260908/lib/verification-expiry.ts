import { and, eq, lt } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { verificationRequests } from '@/server/db/schema';
import { recomputeMemberVerificationLevel } from '@/lib/member-verification-level';

// Advanced Security Phase 4, re-prompted — testing checklist's own
// "Expired verification (>1 year) -> cron marks expired, level
// downgrades." Only 'approved' rows with a past expiresAt are touched
// (pending/rejected/already-expired rows have nothing to expire).
// recomputeMemberVerificationLevel re-derives the member's level fresh
// from live data every call, so flipping the row's status to 'expired'
// here is the only write needed for the downgrade to take effect — the
// level query's own `eq(status, 'approved')` check naturally stops
// matching this row on its own.
export async function expireStaleVerifications(db: typeof Db): Promise<{ expired: number; membersDowngraded: number }> {
  const now = new Date();
  const stale = await db
    .select({ id: verificationRequests.id, memberId: verificationRequests.memberId })
    .from(verificationRequests)
    .where(and(eq(verificationRequests.status, 'approved'), lt(verificationRequests.expiresAt, now)));

  if (stale.length === 0) return { expired: 0, membersDowngraded: 0 };

  const staleIds = stale.map((s) => s.id);
  await db.update(verificationRequests).set({ status: 'expired' }).where(and(eq(verificationRequests.status, 'approved'), lt(verificationRequests.expiresAt, now)));

  const uniqueMemberIds = [...new Set(stale.map((s) => s.memberId))];
  for (const memberId of uniqueMemberIds) {
    await recomputeMemberVerificationLevel(db, memberId);
  }

  return { expired: staleIds.length, membersDowngraded: uniqueMemberIds.length };
}
