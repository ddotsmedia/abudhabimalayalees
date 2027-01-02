import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, count, desc, eq } from 'drizzle-orm';
import { adminProcedure, createTRPCRouter, protectedProcedure } from '@/server/trpc/trpc';
import { suggestions, user } from '@/server/db/schema';
import { ABOUT_SLUGS, KIND_SLUGS } from '@/lib/suggestion-topics';
import { checkRateLimit } from '@/lib/rate-limit';
import { stripTags } from '@/lib/strip-tags';

const message = z.string().max(3000).transform(stripTags).pipe(z.string().trim().min(10).max(2000));
const id = z.object({ id: z.string().uuid() });

export const suggestionsRouter = createTRPCRouter({
  send: protectedProcedure.input(z.object({ about: z.enum(ABOUT_SLUGS), kind: z.enum(KIND_SLUGS), message })).mutation(async ({ ctx, input }) => {
    const limit = await checkRateLimit(`suggestion:user:${ctx.userId}`, 5, 24 * 60 * 60);
    if (!limit.allowed) throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: 'You can send five suggestions a day. Please try again tomorrow.' });
    await ctx.db.insert(suggestions).values({ ...input, ownerId: ctx.userId });
    return { ok: true as const };
  }),
  list: adminProcedure
    .input(z.object({ status: z.enum(['new', 'done']), about: z.enum(ABOUT_SLUGS).optional(), page: z.number().int().min(1).default(1) }))
    .query(async ({ ctx, input }) => {
      const where = input.about ? and(eq(suggestions.status, input.status), eq(suggestions.about, input.about)) : eq(suggestions.status, input.status);
      const [rows, [{ total }]] = await Promise.all([
        ctx.db.select({ id: suggestions.id, about: suggestions.about, kind: suggestions.kind, message: suggestions.message, createdAt: suggestions.createdAt, name: user.name, email: user.email })
          .from(suggestions).innerJoin(user, eq(user.id, suggestions.ownerId)).where(where).orderBy(desc(suggestions.createdAt)).limit(20).offset((input.page - 1) * 20),
        ctx.db.select({ total: count() }).from(suggestions).where(where),
      ]);
      return { rows, total, pages: Math.max(1, Math.ceil(total / 20)) };
    }),
  setStatus: adminProcedure.input(id.extend({ status: z.enum(['new', 'done']) })).mutation(async ({ ctx, input }) => {
    await ctx.db.update(suggestions).set({ status: input.status }).where(eq(suggestions.id, input.id));
    return { ok: true as const };
  }),
  remove: adminProcedure.input(id).mutation(async ({ ctx, input }) => {
    await ctx.db.delete(suggestions).where(eq(suggestions.id, input.id));
    return { ok: true as const };
  }),
});
