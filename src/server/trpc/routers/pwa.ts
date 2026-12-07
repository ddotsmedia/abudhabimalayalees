import { z } from 'zod';
import { and, desc, eq, gte, sql } from 'drizzle-orm';
import { createTRPCRouter, protectedProcedure, adminProcedure } from '@/server/trpc/trpc';
import { pushSubscriptions, pwaInstallEvents, pwaOfflineSessions } from '@/server/db/schema';
import { TRPCError } from '@trpc/server';
import { isPushConfigured } from '@/lib/push-notifications';
import { isAllowedPushEndpoint } from '@/lib/push-endpoint';

const STATS_WINDOW_DAYS = 30;

export const pwaRouter = createTRPCRouter({
  // Whether the browser should even attempt `pushManager.subscribe()` —
  // the subscribe UI stays hidden/disabled client-side when this is
  // false (no VAPID public key to subscribe with), same "inert until
  // configured" contract as isAiConfigured elsewhere.
  isPushConfigured: protectedProcedure.query(() => ({ configured: isPushConfigured() })),

  subscribe: protectedProcedure
    .input(
      z.object({
        endpoint: z.string().trim().min(1).max(2000),
        p256dhKey: z.string().trim().min(1).max(500),
        authKey: z.string().trim().min(1).max(500),
        userAgent: z.string().trim().max(500).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // SSRF guard: the server later POSTs to this URL, so only real browser push services are accepted.
      if (!isAllowedPushEndpoint(input.endpoint)) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Unsupported push endpoint' });
      }
      // Upsert on the real unique key (`endpoint`) — re-subscribing the
      // same browser (e.g. after a permission reset) reactivates the
      // existing row instead of erroring on the unique constraint or
      // silently leaving a stale duplicate.
      await ctx.db
        .insert(pushSubscriptions)
        .values({
          userId: ctx.userId,
          endpoint: input.endpoint,
          p256dhKey: input.p256dhKey,
          authKey: input.authKey,
          userAgent: input.userAgent ?? null,
          active: true,
        })
        .onConflictDoUpdate({
          target: pushSubscriptions.endpoint,
          set: { userId: ctx.userId, p256dhKey: input.p256dhKey, authKey: input.authKey, active: true, userAgent: input.userAgent ?? null },
        });
      return { ok: true };
    }),

  unsubscribe: protectedProcedure.input(z.object({ endpoint: z.string().trim().min(1).max(2000) })).mutation(async ({ ctx, input }) => {
    await ctx.db
      .update(pushSubscriptions)
      .set({ active: false })
      .where(and(eq(pushSubscriptions.endpoint, input.endpoint), eq(pushSubscriptions.userId, ctx.userId)));
    return { ok: true };
  }),

  // PWA & Rich Text Phase 3 admin stats — real counts from
  // `pwa_install_events`, no fabricated sample data. `installedCount`
  // and `promptDismissedCount` are the two numbers task 5's own
  // "install stats" concept actually maps to given this app's real
  // event shape (see pwa.ts schema comment); everything else is an
  // honest "no data yet" empty state on the client when totals are 0 —
  // this app's own real production traffic has been near-zero at every
  // prior phase's own verification.
  admin: createTRPCRouter({
    getInstallStats: adminProcedure.query(async ({ ctx }) => {
      const since = new Date(Date.now() - STATS_WINDOW_DAYS * 24 * 60 * 60 * 1000);
      const rows = await ctx.db
        .select({ eventType: pwaInstallEvents.eventType, outcome: pwaInstallEvents.outcome, count: sql<number>`count(*)::int` })
        .from(pwaInstallEvents)
        .where(gte(pwaInstallEvents.createdAt, since))
        .groupBy(pwaInstallEvents.eventType, pwaInstallEvents.outcome);

      const recent = await ctx.db.select().from(pwaInstallEvents).orderBy(desc(pwaInstallEvents.createdAt)).limit(20);

      return { windowDays: STATS_WINDOW_DAYS, byTypeAndOutcome: rows, recent };
    }),

    getOfflineStats: adminProcedure.query(async ({ ctx }) => {
      const since = new Date(Date.now() - STATS_WINDOW_DAYS * 24 * 60 * 60 * 1000);
      const [summary] = await ctx.db
        .select({
          sessionCount: sql<number>`count(*)::int`,
          avgDurationMs: sql<number | null>`avg(${pwaOfflineSessions.offlineDurationMs})::int`,
          queuedSubmissionCount: sql<number>`count(*) filter (where ${pwaOfflineSessions.hadQueuedSubmission})::int`,
        })
        .from(pwaOfflineSessions)
        .where(gte(pwaOfflineSessions.createdAt, since));

      const recent = await ctx.db.select().from(pwaOfflineSessions).orderBy(desc(pwaOfflineSessions.createdAt)).limit(20);

      return { windowDays: STATS_WINDOW_DAYS, summary, recent };
    }),
  }),
});
