import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, desc, eq, ilike, or } from 'drizzle-orm';
import { adminProcedure, createTRPCRouter, protectedProcedure } from '@/server/trpc/trpc';
import { communityAnswers as answers, communityQuestions as questions } from '@/server/db/schema';
import { TOPIC_SLUGS } from '@/lib/ask-topics';
import { checkRateLimit } from '@/lib/rate-limit';
import { stripTags } from '@/lib/strip-tags';

const text = (min: number, max: number) => z.string().max(max + 1000).transform(stripTags).pipe(z.string().trim().min(min).max(max));
const DAY = 24 * 60 * 60;

/** Questions and answers by members. All of it waits for an admin (see approvals.ts), and none of it carries a name. */
export const askRouter = createTRPCRouter({
  /** Public questions that look like the one being typed, so the same thing is not asked twice. */
  similar: protectedProcedure.input(z.object({ title: z.string().trim().max(160) })).query(async ({ ctx, input }) => {
    const words = [...new Set(input.title.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length >= 4))].slice(0, 8);
    if (words.length === 0) return [];
    const rows = await ctx.db
      .select({ slug: questions.slug, title: questions.title })
      .from(questions)
      .where(and(eq(questions.status, 'approved'), or(...words.map((w) => ilike(questions.title, `%${w}%`)))))
      .orderBy(desc(questions.createdAt))
      .limit(60);
    const need = Math.min(2, words.length);
    return rows
      .map((r) => ({ ...r, hits: words.filter((w) => r.title.toLowerCase().includes(w)).length }))
      .filter((r) => r.hits >= need)
      .sort((a, b) => b.hits - a.hits)
      .slice(0, 3)
      .map(({ slug, title }) => ({ slug, title }));
  }),

  ask: protectedProcedure.input(z.object({ title: text(10, 160), details: text(0, 2000), topic: z.enum(TOPIC_SLUGS) })).mutation(async ({ ctx, input }) => {
    const limit = await checkRateLimit(`ask:question:user:${ctx.userId}`, 5, DAY);
    if (!limit.allowed) throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: 'You can ask five questions a day. Please try again tomorrow.' });
    const words = input.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');
    await ctx.db.insert(questions).values({ ...input, ownerId: ctx.userId, slug: `${words || 'question'}-${randomUUID().slice(0, 8)}` });
    return { ok: true as const };
  }),

  answer: protectedProcedure.input(z.object({ questionId: z.string().uuid(), text: text(10, 3000) })).mutation(async ({ ctx, input }) => {
    const limit = await checkRateLimit(`ask:answer:user:${ctx.userId}`, 20, DAY);
    if (!limit.allowed) throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: 'You can write twenty answers a day. Please try again tomorrow.' });
    const [q] = await ctx.db.select({ id: questions.id }).from(questions).where(and(eq(questions.id, input.questionId), eq(questions.status, 'approved'))).limit(1);
    if (!q) throw new TRPCError({ code: 'NOT_FOUND', message: 'This question is not on the website any more.' });
    await ctx.db.insert(answers).values({ questionId: q.id, text: input.text, ownerId: ctx.userId });
    return { ok: true as const };
  }),

  /** Deletes the member's own question (with its answers) or own answer. */
  remove: protectedProcedure.input(z.object({ kind: z.enum(['question', 'answer']), id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const [gone] =
      input.kind === 'question'
        ? await ctx.db.delete(questions).where(and(eq(questions.id, input.id), eq(questions.ownerId, ctx.userId))).returning({ id: questions.id })
        : await ctx.db.delete(answers).where(and(eq(answers.id, input.id), eq(answers.ownerId, ctx.userId))).returning({ id: answers.id });
    if (!gone) throw new TRPCError({ code: 'NOT_FOUND', message: 'Not found' });
    return { ok: true as const };
  }),

  /** Takes a public question or answer off the website. The text is kept for the admins' records. */
  adminHide: adminProcedure.input(z.object({ kind: z.enum(['question', 'answer']), id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const hidden = { status: 'rejected', note: 'Taken off the website by our team.' };
    const [gone] =
      input.kind === 'question'
        ? await ctx.db.update(questions).set(hidden).where(and(eq(questions.id, input.id), eq(questions.status, 'approved'))).returning({ id: questions.id })
        : await ctx.db.update(answers).set(hidden).where(and(eq(answers.id, input.id), eq(answers.status, 'approved'))).returning({ id: answers.id });
    if (!gone) throw new TRPCError({ code: 'NOT_FOUND', message: 'It is not on the website any more.' });
    return { ok: true as const };
  }),
});
