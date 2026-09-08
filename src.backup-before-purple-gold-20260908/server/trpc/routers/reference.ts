import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { eq } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure } from '@/server/trpc/trpc';
import { members, referenceRequests, user } from '@/server/db/schema';
import { sendEmail } from '@/lib/email';
import { recomputeTrustScore } from '@/lib/trust-score';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://abudhabimalayalees.com';

// Advanced Security Phase 4, re-prompted — Feature 3's public,
// unauthenticated `/reference/{token}` page. A separate top-level
// router (not folded into `members`) since every procedure here is
// deliberately `publicProcedure` — no session, no ctx.userId — matching
// the task's own literal `referee.submitReference` namespace rather
// than this app's usual `member.`-prefixed convention.
export const refereeRouter = createTRPCRouter({
  // Unbriefed but necessary — the public page needs to know the
  // requesting member's name and whether the token is still valid
  // *before* rendering a submit form, same "a mutation-only brief
  // presupposes a query to feed the page" pattern as every prior phase
  // that hit this (e.g. Registration Phase 3.1's registerBusiness).
  getRequestByToken: publicProcedure.input(z.object({ token: z.string().min(1) })).query(async ({ ctx, input }) => {
    const [row] = await ctx.db
      .select({
        status: referenceRequests.status,
        expiresAt: referenceRequests.expiresAt,
        memberName: members.name,
        memberPhoto: members.photo,
      })
      .from(referenceRequests)
      .innerJoin(members, eq(members.id, referenceRequests.memberId))
      .where(eq(referenceRequests.token, input.token))
      .limit(1);

    if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'This reference link is invalid.' });
    if (row.status === 'submitted') throw new TRPCError({ code: 'CONFLICT', message: 'A reference has already been submitted for this request.' });
    if (row.status === 'expired' || row.expiresAt < new Date()) throw new TRPCError({ code: 'NOT_FOUND', message: 'This reference link has expired.' });

    return { memberName: row.memberName, memberPhoto: row.memberPhoto };
  }),

  submitReference: publicProcedure
    .input(
      z.object({
        token: z.string().min(1),
        rating: z.number().min(1).max(5),
        referenceText: z.string().trim().min(50).max(500),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [row] = await ctx.db.select().from(referenceRequests).where(eq(referenceRequests.token, input.token)).limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'This reference link is invalid.' });
      if (row.status === 'submitted') throw new TRPCError({ code: 'CONFLICT', message: 'A reference has already been submitted for this request.' });
      if (row.status === 'expired' || row.expiresAt < new Date()) throw new TRPCError({ code: 'NOT_FOUND', message: 'This reference link has expired.' });

      const submittedAt = new Date();
      await ctx.db
        .update(referenceRequests)
        .set({ status: 'submitted', referenceText: input.referenceText, rating: input.rating.toFixed(1), submittedAt })
        .where(eq(referenceRequests.id, row.id));

      await recomputeTrustScore(ctx.db, row.memberId);

      const [member] = await ctx.db.select({ userId: members.userId }).from(members).where(eq(members.id, row.memberId)).limit(1);
      if (member?.userId) {
        const [owner] = await ctx.db.select({ email: user.email }).from(user).where(eq(user.id, member.userId)).limit(1);
        if (owner?.email) {
          await sendEmail({
            to: owner.email,
            subject: 'You received a new professional reference',
            html: `<p>${row.refereeName || row.refereeEmail} submitted a reference for you. <a href="${APP_URL}/profile/references">View it &rarr;</a></p>`,
          });
        }
      }

      return { success: true };
    }),
});
