import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, eq } from 'drizzle-orm';
import { adminProcedure, createTRPCRouter, protectedProcedure } from '@/server/trpc/trpc';
import { communityNotices as notices } from '@/server/db/schema';
import { NOTICE_SLUGS } from '@/lib/notice-kinds';
import { NOTICE_BAR_KEY, readNoticeBar } from '@/lib/notice-bar';
import { setSetting } from '@/lib/settings';
import { checkRateLimit } from '@/lib/rate-limit';
import { stripTags } from '@/lib/strip-tags';

const text = (min: number, max: number) => z.string().max(max + 1000).transform(stripTags).pipe(z.string().trim().min(min).max(max));
/** A page on this website, or a full https address. Nothing else can be opened from the bar. */
const link = z.string().trim().max(300).regex(/^($|\/(?![/\\])\S*$|https:\/\/\S+$)/, 'Start the link with https:// or /');

export const noticesRouter = createTRPCRouter({
  send: protectedProcedure.input(z.object({ kind: z.enum(NOTICE_SLUGS), title: text(10, 160), details: text(10, 1500) })).mutation(async ({ ctx, input }) => {
    const limit = await checkRateLimit(`notice:user:${ctx.userId}`, 3, 24 * 60 * 60);
    if (!limit.allowed) throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: 'You can send three notices a day. Please try again tomorrow.' });
    await ctx.db.insert(notices).values({ ...input, ownerId: ctx.userId });
    return { ok: true as const };
  }),
  remove: protectedProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const [gone] = await ctx.db.delete(notices).where(and(eq(notices.id, input.id), eq(notices.ownerId, ctx.userId))).returning({ id: notices.id });
    if (!gone) throw new TRPCError({ code: 'NOT_FOUND', message: 'Not found' });
    return { ok: true as const };
  }),
  /** Takes a notice off the website. The text is kept for the admins' records. */
  adminHide: adminProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const [gone] = await ctx.db.update(notices).set({ status: 'rejected', note: 'Taken off the website by our team.' }).where(and(eq(notices.id, input.id), eq(notices.status, 'approved'))).returning({ id: notices.id });
    if (!gone) throw new TRPCError({ code: 'NOT_FOUND', message: 'It is not on the website any more.' });
    return { ok: true as const };
  }),
  bar: adminProcedure.query(() => readNoticeBar()),
  setBar: adminProcedure
    .input(z.object({ on: z.boolean(), text: text(0, 160), link }).refine((v) => !v.on || v.text.length > 0, { message: 'Write the message first.' }))
    .mutation(async ({ ctx, input }) => {
      await setSetting(NOTICE_BAR_KEY, JSON.stringify(input), 'site_config', ctx.userId);
      return { ok: true as const };
    }),
});
