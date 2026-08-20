import { z } from 'zod';
import { and, eq } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';
import { createTRPCRouter, adminProcedure } from '@/server/trpc/trpc';
import { businessAttributeBadges, businesses } from '@/server/db/schema';
import { BUSINESS_ATTRIBUTE_BADGE_VALUES } from '@/server/db/schema/enums';

// Same DrizzleQueryError-wrapping gotcha as businesses.ts's own
// submitReview/claimHandle-style catches (BLOCKERS.md #113) — the real
// SQLSTATE lives on `.cause.code`, not `.code`, for the postgres-js
// driver this app uses.
const UNIQUE_VIOLATION = '23505';
function getPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  if ('code' in err && typeof err.code === 'string') return err.code;
  if ('cause' in err && err.cause && typeof err.cause === 'object' && 'code' in err.cause && typeof err.cause.code === 'string') {
    return err.cause.code;
  }
  return undefined;
}

// FEATURE: Verification System + Digital Badges, scoped down — see
// business-attribute-badges.ts for why this covers only the 4
// genuinely new attributes (woman_owned/minority_owned/eco_friendly/
// award_winner), not a from-scratch verification system this app
// already has (verifyBusiness/setBusinessSuspension in admin.ts). No
// separate verification-log table — assign/remove both run through
// adminProcedure, whose own middleware already writes a real entry to
// admin_audit_logs (see AdminAuditLog/adminAudit.getLog), the same
// generic mechanism every other admin mutation in this app uses rather
// than each feature hand-rolling its own one-off log table.
export const adminBusinessBadgesRouter = createTRPCRouter({
  getBusinessBadges: adminProcedure.input(z.object({ businessId: z.string().uuid() })).query(async ({ ctx, input }) => {
    return ctx.db.select().from(businessAttributeBadges).where(eq(businessAttributeBadges.businessId, input.businessId));
  }),

  assignBadge: adminProcedure
    .input(z.object({ businessId: z.string().uuid(), badgeType: z.enum(BUSINESS_ATTRIBUTE_BADGE_VALUES), notes: z.string().trim().max(2000).optional() }))
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ id: businesses.id }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });

      try {
        const [row] = await ctx.db
          .insert(businessAttributeBadges)
          .values({ businessId: input.businessId, badgeType: input.badgeType, notes: input.notes, assignedByAdminId: ctx.userId })
          .returning();
        return row;
      } catch (err) {
        if (getPgErrorCode(err) === UNIQUE_VIOLATION) {
          throw new TRPCError({ code: 'CONFLICT', message: 'This business already has that badge' });
        }
        throw err;
      }
    }),

  removeBadge: adminProcedure
    .input(z.object({ businessId: z.string().uuid(), badgeType: z.enum(BUSINESS_ATTRIBUTE_BADGE_VALUES) }))
    .mutation(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .delete(businessAttributeBadges)
        .where(and(eq(businessAttributeBadges.businessId, input.businessId), eq(businessAttributeBadges.badgeType, input.badgeType)))
        .returning({ id: businessAttributeBadges.id });
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business does not have that badge' });
      return { id: row.id };
    }),
});
