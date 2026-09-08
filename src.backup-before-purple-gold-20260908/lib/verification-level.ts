import { and, eq, inArray } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { businesses, verificationBadges } from '@/server/db/schema';
import type { BUSINESS_VERIFICATION_LEVEL_VALUES } from '@/server/db/schema/enums';

export type VerificationLevel = (typeof BUSINESS_VERIFICATION_LEVEL_VALUES)[number];

// Business Directory Phase 8.1 — the shared tier-computation helper,
// same "never exported as a tRPC procedure itself, always called from
// inside one that's already gated" convention as src/lib/badges.ts's
// own setBusinessBadge. Called from three places: adminVerifyLicense
// (after its existing setBusinessBadge call, since a license approval
// can push a business from basic to advanced), admin.setAddressVerification
// (the new distinct premium-tier action), and admin.verifyBusiness
// (after its own approve/reject, since email/phone/license may already
// be in place by the time a business is approved) — plus
// businesses.requestVerification itself, so a submission's tier is
// current even before any admin acts on it.
//
// Tier logic (task 2's own literal definitions):
//   - basic: the business owner (businesses.ownerId, a `user.id`) has
//     both 'email' and 'phone' verification_badges rows. These are the
//     same auto-granted personal badges profile.ts's ensureAutoBadges
//     already sets from Better Auth's own emailVerified/
//     phoneNumberVerified fields — reused here, not recomputed.
//   - advanced: basic AND the business itself holds a 'license'
//     verification_badges row (businessId-scoped). Deliberately reads
//     the badge, not `licenses.isVerified` directly — the badge is
//     already the canonical, admin-synced signal (adminVerifyLicense
//     keeps it in sync as a side effect of its own approve/reject), so
//     checking it here instead of a second, parallel `licenses` query
//     avoids a second source of truth for the same fact.
//   - premium: advanced AND businesses.addressVerifiedAt is set (the
//     new, genuinely unbriefed "site visit or ID check" signal — see
//     BLOCKERS.md).
//   - unverified: none of the above hold.
export async function recomputeVerificationLevel(db: typeof Db, businessId: string): Promise<VerificationLevel> {
  const [business] = await db
    .select({ ownerId: businesses.ownerId, addressVerifiedAt: businesses.addressVerifiedAt })
    .from(businesses)
    .where(eq(businesses.id, businessId))
    .limit(1);

  if (!business) return 'unverified';

  let level: VerificationLevel = 'unverified';

  if (business.ownerId) {
    const ownerBadgeRows = await db
      .select({ badgeType: verificationBadges.badgeType })
      .from(verificationBadges)
      .where(and(eq(verificationBadges.userId, business.ownerId), inArray(verificationBadges.badgeType, ['email', 'phone'])));
    const ownerBadgeTypes = new Set(ownerBadgeRows.map((r) => r.badgeType));
    const hasBasic = ownerBadgeTypes.has('email') && ownerBadgeTypes.has('phone');

    if (hasBasic) {
      level = 'basic';

      const [licenseBadge] = await db
        .select({ badgeType: verificationBadges.badgeType })
        .from(verificationBadges)
        .where(and(eq(verificationBadges.businessId, businessId), eq(verificationBadges.badgeType, 'license')))
        .limit(1);

      if (licenseBadge) {
        level = 'advanced';
        if (business.addressVerifiedAt) level = 'premium';
      }
    }
  }

  await db
    .update(businesses)
    .set({ verificationLevel: level, verificationCheckedAt: new Date() })
    .where(eq(businesses.id, businessId));

  return level;
}
