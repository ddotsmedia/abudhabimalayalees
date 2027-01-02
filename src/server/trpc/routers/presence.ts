import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { createTRPCRouter, protectedProcedure, publicProcedure, ownMemberProcedure } from '@/server/trpc/trpc';
import { members, businesses } from '@/server/db/schema';

// Animations & Real-time Phase 1 — "online status"/"last seen." No
// presence system of any kind existed anywhere in this app before this
// phase (checked before building). "Online" is derived, not stored as a
// boolean: a member counts as online if `lastActiveAt` is within this
// window — this polling architecture has no way to detect a real
// disconnect event, so a persistent "isOnline" flag would just be a lie
// that never flips back to false. See BLOCKERS.md #244 for why
// "now viewing this profile" (who else is looking at this page right
// now) was deliberately NOT built — it needs genuine multi-user
// broadcast, exactly the Socket.io capability this project chose not
// to add.
export const ONLINE_WINDOW_MS = 2 * 60 * 1000;

export const presenceRouter = createTRPCRouter({
  // Called by a client-side heartbeat (~every 30s, `visibilitychange`-
  // aware so it stops while the tab is backgrounded/closed) — not a
  // per-request middleware touch. A middleware-level "touch on every
  // authenticated tRPC call" was considered and rejected: this app's
  // dashboard alone fires many tRPC calls per minute per active user,
  // and a signal that only ever needs ~30s freshness doesn't need a DB
  // write on every single one of them. See BLOCKERS.md #244.
  heartbeat: protectedProcedure.mutation(async ({ ctx }) => {
    await ctx.db.update(members).set({ lastActiveAt: new Date() }).where(eq(members.userId, ctx.userId));
    return { ok: true };
  }),

  // Public — the same "anyone browsing the directory can see a
  // presence dot" posture as the profile page itself (member profiles
  // default to publicly visible; this doesn't leak anything beyond
  // "recently active or not," no different from an ordinary chat app's
  // online dot).
  getStatus: ownMemberProcedure
    .input(z.object({ memberId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db.select({ lastActiveAt: members.lastActiveAt }).from(members).where(eq(members.id, input.memberId)).limit(1);
      if (!row?.lastActiveAt) return { online: false, lastActiveAt: null as Date | null };
      const online = Date.now() - new Date(row.lastActiveAt).getTime() < ONLINE_WINDOW_MS;
      return { online, lastActiveAt: row.lastActiveAt };
    }),

  // Business-directory profile page's own equivalent: the "member" the
  // presence dot represents is the business's owner, resolved from
  // `businesses.ownerId` (a user id, not a member id) — silently
  // returns offline/null if the owner never completed a member profile,
  // same "nowhere to show it" posture as the review-notification skip
  // in businesses.submitReview.
  getStatusForBusinessOwner: publicProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business?.ownerId) return { online: false, lastActiveAt: null as Date | null };
      const [row] = await ctx.db.select({ lastActiveAt: members.lastActiveAt }).from(members).where(eq(members.userId, business.ownerId)).limit(1);
      if (!row?.lastActiveAt) return { online: false, lastActiveAt: null as Date | null };
      const online = Date.now() - new Date(row.lastActiveAt).getTime() < ONLINE_WINDOW_MS;
      return { online, lastActiveAt: row.lastActiveAt };
    }),
});
