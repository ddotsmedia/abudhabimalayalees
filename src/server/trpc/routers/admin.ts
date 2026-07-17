import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { count, eq, desc } from 'drizzle-orm';
import { createTRPCRouter, adminProcedure } from '@/server/trpc/trpc';
import { members, businesses, jobs, galleryImages, events, llhRegistrations, classifieds, posts, user } from '@/server/db/schema';
import { setBusinessBadge } from '@/lib/badges';
import { sendEmail } from '@/lib/email';

const ADMIN_PAGE_SIZE = 30;

// Counts span every domain table, so this lives on its own router rather
// than being bolted onto one of members/businesses/jobs/gallery/events.
export const adminRouter = createTRPCRouter({
  dashboardCounts: adminProcedure.query(async ({ ctx }) => {
    const [
      [membersTotal],
      [businessesTotal],
      [jobsTotal],
      [galleryTotal],
      [eventsTotal],
      [llhTotal],
      [classifiedsTotal],
      [newsTotal],
    ] = await Promise.all([
      ctx.db.select({ total: count() }).from(members),
      ctx.db.select({ total: count() }).from(businesses),
      ctx.db.select({ total: count() }).from(jobs),
      ctx.db.select({ total: count() }).from(galleryImages),
      ctx.db.select({ total: count() }).from(events),
      ctx.db.select({ total: count() }).from(llhRegistrations),
      ctx.db.select({ total: count() }).from(classifieds),
      ctx.db.select({ total: count() }).from(posts),
    ]);

    return {
      members: membersTotal?.total ?? 0,
      businesses: businessesTotal?.total ?? 0,
      jobs: jobsTotal?.total ?? 0,
      galleryImages: galleryTotal?.total ?? 0,
      events: eventsTotal?.total ?? 0,
      llhRegistrations: llhTotal?.total ?? 0,
      classifieds: classifiedsTotal?.total ?? 0,
      newsPosts: newsTotal?.total ?? 0,
    };
  }),

  // Registration Phase 4.1 task 2 — "manual approval for license/business
  // badges." `license`/`business` are the only two badge types this
  // procedure handles (email/phone/linkedin are auto-granted, see
  // profile.ts's own ensureAutoBadges — an admin has no "approve" action
  // to take for those). `verified: false` deletes the badge row outright
  // rather than leaving a disabled one lying around — there's no
  // "rejected" state in task 1's own schema, just a badge existing or
  // not. Businesses.adminVerifyLicense (Phase 3.1) already has its own
  // approve/reject toggle for a specific `licenses` row; it calls into
  // this same upsert/delete logic for the `license` badge type so
  // approving a license there doesn't leave a second, separate "grant
  // the badge" step for the admin to remember. `business` (task 4's
  // "Phase 3.1 + 4.2") has no other admin surface yet — a real
  // "verified business" program is future work (Phase 4.2) — so this is
  // the only way to grant it for now.
  verifyBadge: adminProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        badgeType: z.enum(['license', 'business']),
        verified: z.boolean(),
        expiresAt: z.string().trim().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return setBusinessBadge(ctx.db, input.businessId, input.badgeType, input.verified, input.expiresAt ? new Date(input.expiresAt) : null);
    }),

  // Registration Phase 4.2 — the real business-verification workflow
  // Phase 4.1's own comment above flagged as future work. Paginated,
  // same shape as every other adminList-style query in this codebase.
  getPendingBusinessVerifications: adminProcedure
    .input(z.object({ page: z.number().int().min(1).default(1) }))
    .query(async ({ ctx, input }) => {
      const where = eq(businesses.verificationStatus, 'pending');
      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select()
          .from(businesses)
          .where(where)
          .orderBy(desc(businesses.createdAt))
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(businesses).where(where),
      ]);
      const total = totalRows[0]?.total ?? 0;
      return {
        items: rows,
        page: input.page,
        pageSize: ADMIN_PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
      };
    }),

  // Task 2's "business_id + approval bool + notes." Keeps the Phase 4.1
  // `business` verification badge in sync (setBusinessBadge) so
  // /business-directory/[id]'s existing badge display picks up an
  // approval with no separate step — approving here IS granting the
  // badge, not a parallel action an admin could forget. Notifies the
  // business owner by email (task 4), skipped entirely if there's no
  // linked owner account or no email address on file, and silently
  // logged instead of sent if Resend isn't configured (src/lib/email.ts).
  verifyBusiness: adminProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        approved: z.boolean(),
        notes: z.string().trim().max(2000).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [result] = await ctx.db
        .update(businesses)
        .set({
          verificationStatus: input.approved ? 'verified' : 'rejected',
          verificationNotes: input.notes ?? null,
          verifiedAt: new Date(),
          verifiedByAdminId: ctx.userId,
          updatedAt: new Date(),
        })
        .where(eq(businesses.id, input.businessId))
        .returning();

      if (!result) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });

      await setBusinessBadge(ctx.db, input.businessId, 'business', input.approved);

      if (result.ownerId) {
        const [owner] = await ctx.db.select({ email: user.email }).from(user).where(eq(user.id, result.ownerId)).limit(1);
        if (owner?.email) {
          const subject = input.approved ? 'Your business has been verified' : 'Your business verification was not approved';
          const html = input.approved
            ? `<p>Good news — <strong>${result.name}</strong> has been verified on Abu Dhabi Malayalees. The Verified Business badge is now live on your directory listing.</p>`
            : `<p><strong>${result.name}</strong>'s verification was not approved this time.</p>${
                input.notes ? `<p>Reviewer notes: ${input.notes}</p>` : ''
              }<p>You can update your details and re-submit for review.</p>`;
          await sendEmail({ to: owner.email, subject, html });
        }
      }

      return result;
    }),
});
