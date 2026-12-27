import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, desc, eq, gte, isNull, or, sql } from 'drizzle-orm';
import { adminProcedure, createTRPCRouter, protectedProcedure, publicProcedure } from '@/server/trpc/trpc';
import { admGroupRegistrations, cardApplications, llhRegistrations, privilegeCards } from '@/server/db/schema';
import { findMembership } from '@/server/group-membership';

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(new Date());
const open = () => and(eq(privilegeCards.isPublished, true), or(isNull(privilegeCards.lastDate), gte(privilegeCards.lastDate, today())));
const blank = (v: string | undefined) => v || null;
const publicFields = { id: privilegeCards.id, company: privilegeCards.company, benefit: privilegeCards.benefit, details: privilegeCards.details, question: privilegeCards.question, lastDate: privilegeCards.lastDate, openedAt: privilegeCards.openedAt };

export const privilegeCardsRouter = createTRPCRouter({
  list: publicProcedure.query(({ ctx }) => ctx.db.select(publicFields).from(privilegeCards).where(open()).orderBy(desc(privilegeCards.openedAt)).limit(100)),

  /** The signed-in member's own applications. Kept after a card closes. */
  mine: protectedProcedure.query(async ({ ctx }) => {
    const member = await findMembership(ctx.db, ctx.userId);
    if (!member) return { member: null, applications: [] };
    const applications = await ctx.db
      .select({ cardId: cardApplications.cardId, company: privilegeCards.company, benefit: privilegeCards.benefit, status: cardApplications.status, note: cardApplications.note, answer: cardApplications.answer, question: privilegeCards.question })
      .from(cardApplications)
      .innerJoin(privilegeCards, eq(privilegeCards.id, cardApplications.cardId))
      .where(eq(cardApplications.memberId, member.id))
      .orderBy(desc(cardApplications.createdAt));
    return { member: { memberNo: member.memberNo, fullName: member.fullName, status: member.status }, applications };
  }),

  /** Everything the signed-in member has given us, for the "My details" page. Only their own. */
  myDetails: protectedProcedure.query(async ({ ctx }) => {
    const member = await findMembership(ctx.db, ctx.userId);
    if (!member) return null;
    const [row] = await ctx.db
      .select({ fullName: admGroupRegistrations.fullName, whatsappNumber: admGroupRegistrations.whatsappNumber, uaeLocation: admGroupRegistrations.uaeLocation, keralaLocation: admGroupRegistrations.keralaLocation, profession: admGroupRegistrations.profession })
      .from(admGroupRegistrations)
      .where(eq(admGroupRegistrations.id, member.id))
      .limit(1);
    const [llh] = await ctx.db.select({ status: llhRegistrations.status }).from(llhRegistrations).where(eq(llhRegistrations.whatsappNumber, member.whatsappNumber)).limit(1);
    return { ...row, memberNo: member.memberNo, status: member.status, llhStatus: llh?.status ?? null };
  }),

  /** A member corrects their answer while the application is still waiting. */
  changeAnswer: protectedProcedure
    .input(z.object({ cardId: z.string().uuid(), answer: z.string().trim().min(1).max(300).regex(/^[^<>]*$/) }))
    .mutation(async ({ ctx, input }) => {
      const member = await findMembership(ctx.db, ctx.userId);
      const [row] = member
        ? await ctx.db.update(cardApplications).set({ answer: input.answer }).where(and(eq(cardApplications.cardId, input.cardId), eq(cardApplications.memberId, member.id), eq(cardApplications.status, 'pending'))).returning({ id: cardApplications.id })
        : [];
      if (!row) throw new TRPCError({ code: 'FORBIDDEN', message: 'This application can no longer be changed.' });
      return { ok: true as const };
    }),

  /** One tap: the member's saved details are used. Only with their agreement, and once for each card. */
  applyForCard: protectedProcedure
    .input(z.object({ cardId: z.string().uuid(), answer: z.string().trim().max(300).regex(/^[^<>]*$/).optional(), consent: z.literal(true) }))
    .mutation(async ({ ctx, input }) => {
      const member = await findMembership(ctx.db, ctx.userId);
      if (!member || member.status === 'rejected') throw new TRPCError({ code: 'FORBIDDEN', message: 'You need a membership to apply.' });
      const [card] = await ctx.db.select({ question: privilegeCards.question }).from(privilegeCards).where(and(eq(privilegeCards.id, input.cardId), open())).limit(1);
      if (!card) throw new TRPCError({ code: 'NOT_FOUND', message: 'This card is closed.' });
      if (card.question && !input.answer) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Please answer the question.' });
      await ctx.db.insert(cardApplications).values({ cardId: input.cardId, memberId: member.id, answer: card.question ? input.answer : null }).onConflictDoNothing();
      return { ok: true as const };
    }),

  adminList: adminProcedure.query(({ ctx }) =>
    ctx.db
      .select({
        ...publicFields,
        isPublished: privilegeCards.isPublished,
        total: sql<number>`(select count(*)::int from card_applications a where a.card_id = "privilege_cards"."id")`,
        waiting: sql<number>`(select count(*)::int from card_applications a where a.card_id = "privilege_cards"."id" and a.status = 'pending')`,
      })
      .from(privilegeCards)
      .orderBy(desc(privilegeCards.createdAt))
      .limit(200)
  ),

  adminSave: adminProcedure
    .input(
      z.object({
        id: z.string().uuid().optional(),
        company: z.string().trim().min(2).max(160),
        benefit: z.string().trim().min(3).max(200),
        details: z.string().trim().max(1000).optional().transform(blank),
        question: z.string().trim().max(200).optional().transform(blank),
        lastDate: z.string().trim().regex(/^(\d{4}-\d{2}-\d{2})?$/).optional().transform(blank),
        isPublished: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...values } = input;
      const openedAt = values.isPublished ? sql`coalesce(${privilegeCards.openedAt}, now())` : undefined;
      const [row] = id
        ? await ctx.db.update(privilegeCards).set({ ...values, openedAt }).where(eq(privilegeCards.id, id)).returning({ id: privilegeCards.id })
        : await ctx.db.insert(privilegeCards).values({ ...values, openedAt: values.isPublished ? new Date() : null }).returning({ id: privilegeCards.id });
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Card not found' });
      return row;
    }),

  adminDelete: adminProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    await ctx.db.delete(privilegeCards).where(eq(privilegeCards.id, input.id));
    return { ok: true as const };
  }),

  /** Everyone here agreed to share their details with this company. */
  adminApplications: adminProcedure.input(z.object({ cardId: z.string().uuid() })).query(({ ctx, input }) =>
    ctx.db
      .select({
        id: cardApplications.id, status: cardApplications.status, note: cardApplications.note, answer: cardApplications.answer, consentAt: cardApplications.consentAt,
        memberNo: admGroupRegistrations.memberNo, fullName: admGroupRegistrations.fullName, whatsappNumber: admGroupRegistrations.whatsappNumber, uaeLocation: admGroupRegistrations.uaeLocation,
      })
      .from(cardApplications)
      .innerJoin(admGroupRegistrations, eq(admGroupRegistrations.id, cardApplications.memberId))
      .where(eq(cardApplications.cardId, input.cardId))
      .orderBy(cardApplications.createdAt)
  ),

  adminDecide: adminProcedure
    .input(z.object({ id: z.string().uuid(), status: z.enum(['pending', 'approved', 'rejected']), note: z.string().trim().max(300).optional() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.update(cardApplications).set({ status: input.status, note: input.status === 'rejected' ? input.note || null : null }).where(eq(cardApplications.id, input.id));
      return { ok: true as const };
    }),
});
