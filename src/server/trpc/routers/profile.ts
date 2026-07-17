import { z } from 'zod';
import { sql, and, asc, eq, gt, isNull, or } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, protectedProcedure } from '@/server/trpc/trpc';
import type { db as Db } from '@/server/db';
import { verificationBadges, user, account, userComplianceStatus } from '@/server/db/schema';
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

  // Registration Phase 4.3 — not named in the brief's own task 2 list
  // (which only names `updateComplianceStatus`), but the /profile
  // compliance card and /complete-profile's save gate both need to read
  // current acceptance state before rendering, the same "a query needs
  // to exist alongside the mutation the brief actually asked for"
  // pattern as Phase 2.2's listSkillsCatalog. A user with no row yet
  // (never saved either checkbox) gets all-false/null defaults, not a
  // 404 — same "create on save" shape as every other own-profile query
  // in this codebase.
  getComplianceStatus: protectedProcedure.query(async ({ ctx }) => {
    const [row] = await ctx.db.select().from(userComplianceStatus).where(eq(userComplianceStatus.userId, ctx.userId)).limit(1);
    return row ?? { hasAgreedToPrivacyPolicy: false, hasAgreedToDataProcessing: false, agreedAt: null as Date | null };
  }),

  // Task 2's own field list. `agreedAt` is set the first time both
  // booleans are true together (not on every save, and never cleared
  // once set) — it records the moment of full agreement, not the
  // timestamp of whichever edit happened to touch the row last.
  updateComplianceStatus: protectedProcedure
    .input(
      z.object({
        hasAgreedToPrivacyPolicy: z.boolean(),
        hasAgreedToDataProcessing: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db
        .select({ agreedAt: userComplianceStatus.agreedAt })
        .from(userComplianceStatus)
        .where(eq(userComplianceStatus.userId, ctx.userId))
        .limit(1);
      const bothAccepted = input.hasAgreedToPrivacyPolicy && input.hasAgreedToDataProcessing;
      const agreedAt = bothAccepted ? (existing?.agreedAt ?? new Date()) : (existing?.agreedAt ?? null);

      const [result] = await ctx.db
        .insert(userComplianceStatus)
        .values({
          userId: ctx.userId,
          hasAgreedToPrivacyPolicy: input.hasAgreedToPrivacyPolicy,
          hasAgreedToDataProcessing: input.hasAgreedToDataProcessing,
          agreedAt,
        })
        .onConflictDoUpdate({
          target: userComplianceStatus.userId,
          set: { hasAgreedToPrivacyPolicy: input.hasAgreedToPrivacyPolicy, hasAgreedToDataProcessing: input.hasAgreedToDataProcessing, agreedAt },
        })
        .returning();
      return result;
    }),
});
