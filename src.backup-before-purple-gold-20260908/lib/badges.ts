import { sql, and, eq } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { verificationBadges } from '@/server/db/schema';
import type { BADGE_TYPE_VALUES } from '@/server/db/schema/enums';

// Registration Phase 4.1 — shared by admin.verifyBadge (the general
// manual-approval tool) and businesses.adminVerifyLicense (Phase 3.1's
// existing per-license approve/reject, which grants/revokes the
// `license` badge as a side effect of its own approve action, so an
// admin never has to take two separate actions for one approval). Never
// exported as a tRPC procedure itself — always called from inside one
// that's already adminProcedure-gated.
export async function setBusinessBadge(
  db: typeof Db,
  businessId: string,
  badgeType: (typeof BADGE_TYPE_VALUES)[number],
  verified: boolean,
  expiresAt?: Date | null
) {
  if (!verified) {
    await db.delete(verificationBadges).where(and(eq(verificationBadges.businessId, businessId), eq(verificationBadges.badgeType, badgeType)));
    return null;
  }

  const [result] = await db
    .insert(verificationBadges)
    .values({ businessId, badgeType, verifiedByMethod: 'admin', expiresAt: expiresAt ?? null })
    .onConflictDoUpdate({
      target: [verificationBadges.businessId, verificationBadges.badgeType],
      targetWhere: sql`${verificationBadges.businessId} IS NOT NULL`,
      set: { verifiedAt: new Date(), verifiedByMethod: 'admin', expiresAt: expiresAt ?? null },
    })
    .returning();
  return result;
}
