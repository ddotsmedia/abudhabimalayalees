import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, count, desc, eq, isNull, sql } from 'drizzle-orm';
import { createTRPCRouter, protectedProcedure } from '@/server/trpc/trpc';
import type { db as Db } from '@/server/db';
import { members, notifications, notificationPreferences } from '@/server/db/schema';

async function resolveOwnMemberId(db: typeof Db, userId: string): Promise<string> {
  const [row] = await db.select({ id: members.id }).from(members).where(eq(members.userId, userId)).limit(1);
  if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });
  return row.id;
}

// Engagement Phase 5, re-prompted — Feature 4's member-facing
// notification inbox + preferences. `sendNotification` (the writer
// side, called from endorseSkill/achievements/etc.) lives in
// src/lib/notifications.ts, not here — this router is purely the
// reader/management surface a real client calls.
export const notificationRouter = createTRPCRouter({
  // Task's own literal "read=false first, then created_at DESC."
  getNotifications: protectedProcedure
    .input(z.object({ limit: z.number().int().min(1).max(100).default(20), offset: z.number().int().min(0).default(0) }))
    .query(async ({ ctx, input }) => {
      // a signed-in user without a member profile simply has no notifications (was NOT_FOUND -> 404 in the bell)
      const [own] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!own) return { notifications: [], unreadCount: 0 };
      const memberId = own.id;
      const where = and(eq(notifications.memberId, memberId), isNull(notifications.deletedAt));

      const [rows, [{ unread }]] = await Promise.all([
        ctx.db
          .select()
          .from(notifications)
          .where(where)
          .orderBy(sql`${notifications.read} asc`, desc(notifications.createdAt))
          .limit(input.limit)
          .offset(input.offset),
        ctx.db.select({ unread: count() }).from(notifications).where(and(eq(notifications.memberId, memberId), isNull(notifications.deletedAt), eq(notifications.read, false))),
      ]);

      return { notifications: rows, unreadCount: unread };
    }),

  markAsRead: protectedProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const memberId = await resolveOwnMemberId(ctx.db, ctx.userId);
    await ctx.db.update(notifications).set({ read: true }).where(and(eq(notifications.id, input.id), eq(notifications.memberId, memberId)));
    return { success: true };
  }),

  markAllAsRead: protectedProcedure.mutation(async ({ ctx }) => {
    const memberId = await resolveOwnMemberId(ctx.db, ctx.userId);
    await ctx.db.update(notifications).set({ read: true }).where(and(eq(notifications.memberId, memberId), eq(notifications.read, false)));
    return { success: true };
  }),

  deleteNotification: protectedProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const memberId = await resolveOwnMemberId(ctx.db, ctx.userId);
    await ctx.db.update(notifications).set({ deletedAt: new Date() }).where(and(eq(notifications.id, input.id), eq(notifications.memberId, memberId)));
    return { success: true };
  }),

  getPreferences: protectedProcedure.query(async ({ ctx }) => {
    const memberId = await resolveOwnMemberId(ctx.db, ctx.userId);
    const [existing] = await ctx.db.select().from(notificationPreferences).where(eq(notificationPreferences.memberId, memberId)).limit(1);
    if (existing) return existing;
    const [created] = await ctx.db.insert(notificationPreferences).values({ memberId }).onConflictDoNothing({ target: notificationPreferences.memberId }).returning();
    return created ?? (await ctx.db.select().from(notificationPreferences).where(eq(notificationPreferences.memberId, memberId)).limit(1))[0];
  }),

  updatePreferences: protectedProcedure
    .input(
      z.object({
        endorsement: z.boolean().optional(),
        profileView: z.boolean().optional(),
        recommendation: z.boolean().optional(),
        message: z.boolean().optional(),
        jobMatch: z.boolean().optional(),
        event: z.boolean().optional(),
        achievement: z.boolean().optional(),
        review: z.boolean().optional(),
        dailyDigest: z.boolean().optional(),
        weeklyDigest: z.boolean().optional(),
        quietHoursStart: z
          .string()
          .regex(/^\d{2}:\d{2}$/)
          .nullable()
          .optional(),
        quietHoursEnd: z
          .string()
          .regex(/^\d{2}:\d{2}$/)
          .nullable()
          .optional(),
        timezone: z.string().trim().max(50).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const memberId = await resolveOwnMemberId(ctx.db, ctx.userId);

      // Task's own "Validate: quiet_hours_start < quiet_hours_end if both
      // provided" — read against whichever value (new or already-stored)
      // ends up in effect after this patch, not just the two fields when
      // both happen to be present in the same call.
      const [existing] = await ctx.db.select().from(notificationPreferences).where(eq(notificationPreferences.memberId, memberId)).limit(1);
      const effectiveStart = input.quietHoursStart !== undefined ? input.quietHoursStart : existing?.quietHoursStart;
      const effectiveEnd = input.quietHoursEnd !== undefined ? input.quietHoursEnd : existing?.quietHoursEnd;
      if (effectiveStart && effectiveEnd && effectiveStart >= effectiveEnd) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Quiet hours start must be before end.' });
      }

      const patch = { ...input, updatedAt: new Date() };
      const [row] = await ctx.db
        .insert(notificationPreferences)
        .values({ memberId, ...patch })
        .onConflictDoUpdate({ target: notificationPreferences.memberId, set: patch })
        .returning();

      return row;
    }),
});
