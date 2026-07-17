import { z } from 'zod';
import { count } from 'drizzle-orm';
import { createTRPCRouter, adminProcedure } from '@/server/trpc/trpc';
import { members, businesses, jobs, galleryImages, events, llhRegistrations, classifieds, posts } from '@/server/db/schema';
import { setBusinessBadge } from '@/lib/badges';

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
});
