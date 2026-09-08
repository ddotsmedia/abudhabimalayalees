import { and, eq } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { members, user, verificationRequests } from '@/server/db/schema';
import { checkVerificationLevelAchievements } from '@/lib/achievements';

export type MemberVerificationLevel = 0 | 1 | 2 | 3 | 4;

// Advanced Security Phase 4.1 — the shared level-computation helper, same
// "never exported as a tRPC procedure itself, always called from inside
// one that's already gated" convention as src/lib/verification-level.ts's
// own recomputeVerificationLevel (the business-tier equivalent this
// mirrors). Called lazily from verification.getMyRequests (so a member's
// level updates the moment they check their own status after verifying
// email/phone elsewhere, with no dedicated webhook) and from
// admin.reviewVerification (after every approve/reject).
//
// Levels are strictly sequential (task's own literal ordering) — each one
// requires the one before it:
//   - 1: user.emailVerified (Better Auth's own field, same source of
//     truth ensureAutoBadges already reads for the 'email' badge).
//   - 2: level 1 AND user.phoneNumberVerified (the existing phone-number
//     OTP plugin's own field).
//   - 3: level 2 AND an 'approved' verification_requests row of type
//     'document' exists for this member (admin-reviewed Emirates ID/
//     passport).
//   - 4: level 3 AND an 'approved' verification_requests row of type
//     'professional' exists (admin-verified employment).
export async function recomputeMemberVerificationLevel(db: typeof Db, memberId: string): Promise<MemberVerificationLevel> {
  const [member] = await db.select({ userId: members.userId }).from(members).where(eq(members.id, memberId)).limit(1);
  if (!member) return 0;

  let level: MemberVerificationLevel = 0;

  if (member.userId) {
    const [userRow] = await db
      .select({ emailVerified: user.emailVerified, phoneNumberVerified: user.phoneNumberVerified })
      .from(user)
      .where(eq(user.id, member.userId))
      .limit(1);

    if (userRow?.emailVerified) {
      level = 1;
      if (userRow.phoneNumberVerified) {
        level = 2;

        const [documentApproval] = await db
          .select({ id: verificationRequests.id })
          .from(verificationRequests)
          .where(and(eq(verificationRequests.memberId, memberId), eq(verificationRequests.verificationType, 'document'), eq(verificationRequests.status, 'approved')))
          .limit(1);

        if (documentApproval) {
          level = 3;

          const [professionalApproval] = await db
            .select({ id: verificationRequests.id })
            .from(verificationRequests)
            .where(and(eq(verificationRequests.memberId, memberId), eq(verificationRequests.verificationType, 'professional'), eq(verificationRequests.status, 'approved')))
            .limit(1);

          if (professionalApproval) level = 4;
        }
      }
    }
  }

  await db.update(members).set({ verificationLevel: level }).where(eq(members.id, memberId));

  // Engagement Phase 5, re-prompted — task's own "Verification level 2"/
  // "Verification level 3" triggers.
  await checkVerificationLevelAchievements(db, memberId, level);

  return level;
}
