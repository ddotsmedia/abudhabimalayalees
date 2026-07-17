import { z } from 'zod';
import { sql, and, asc, eq, gt, isNull, or } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure } from '@/server/trpc/trpc';
import type { db as Db } from '@/server/db';
import { verificationBadges, user, account } from '@/server/db/schema';
import { BADGE_TYPE_VALUES } from '@/server/db/schema/enums';

// Registration Phase 4.1 task 4's precedence: email/phone/linkedin are
// "auto-granted on verification" — there's no dedicated event/webhook to
// hook for that (Better Auth owns email-otp/phone-number verification
// internally, and this app never added its own hook for either), so this
// computes the 3 auto badges lazily against their real source of truth
// (`user.emailVerified`/`user.phoneNumberVerified`/an `account` row with
// `providerId: 'linkedin'`) the moment anyone asks for a user's badges,
// backfilling a real `verification_badges` row the first time each is
// observed true. `verifiedAt` on an auto badge therefore means "the
// first time this system checked and found it true," not the literal
// historical moment verification happened — no earlier timestamp exists
// anywhere in this schema to backfill from. See BLOCKERS.md.
async function ensureAutoBadges(db: typeof Db, userId: string) {
  const [userRow] = await db
    .select({ emailVerified: user.emailVerified, phoneNumberVerified: user.phoneNumberVerified })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  if (!userRow) return;

  const [linkedinAccount] = await db
    .select({ id: account.id })
    .from(account)
    .where(and(eq(account.userId, userId), eq(account.providerId, 'linkedin')))
    .limit(1);

  const toEnsure: (typeof BADGE_TYPE_VALUES)[number][] = [];
  if (userRow.emailVerified) toEnsure.push('email');
  if (userRow.phoneNumberVerified) toEnsure.push('phone');
  if (linkedinAccount) toEnsure.push('linkedin');
  if (toEnsure.length === 0) return;

  await Promise.all(
    toEnsure.map((badgeType) =>
      db
        .insert(verificationBadges)
        .values({ userId, badgeType, verifiedByMethod: 'auto' })
        .onConflictDoNothing({
          target: [verificationBadges.userId, verificationBadges.badgeType],
          where: sql`${verificationBadges.userId} IS NOT NULL`,
        })
    )
  );
}

// Task 3's "if badge exists and not expired" — expiresAt is nullable
// (most badges never expire), so a row counts as active whenever
// expiresAt is null OR still in the future.
const notExpired = or(isNull(verificationBadges.expiresAt), gt(verificationBadges.expiresAt, new Date()));

export const profileRouter = createTRPCRouter({
  // Spans both directories (task 3: "/directory/[id] and
  // /business-directory/[id]") — a person's badges are keyed by
  // `userId` (the `user` auth table a member profile links to, via
  // `members.userId`), a business's by `businessId`. Neither directory
  // page ever needs both in one call, hence the union input rather than
  // two separate procedures.
  getVerifications: publicProcedure
    .input(z.union([z.object({ userId: z.string().trim().min(1) }), z.object({ businessId: z.string().uuid() })]))
    .query(async ({ ctx, input }) => {
      if ('userId' in input) {
        await ensureAutoBadges(ctx.db, input.userId);
        return ctx.db
          .select()
          .from(verificationBadges)
          .where(and(eq(verificationBadges.userId, input.userId), notExpired))
          .orderBy(asc(verificationBadges.badgeType));
      }

      return ctx.db
        .select()
        .from(verificationBadges)
        .where(and(eq(verificationBadges.businessId, input.businessId), notExpired))
        .orderBy(asc(verificationBadges.badgeType));
    }),
});
