import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, count, desc, eq, ne, sql, or } from 'drizzle-orm';
import { adminProcedure, createTRPCRouter, protectedProcedure } from '@/server/trpc/trpc';
import { events, members, organisations, user } from '@/server/db/schema';
import { ORGANISATION_KINDS } from '@/lib/organisation-kinds';
import { checkRateLimit } from '@/lib/rate-limit';
import { normalizeUaeWhatsapp } from '@/lib/llh-validation';
import { sendNotification } from '@/lib/notifications';

const line = (max: number, min = 2) => z.string().trim().min(min).max(max).regex(/^[^<>]*$/, 'Please leave out the signs < and >.');
const STATUS = ['pending', 'approved', 'rejected'] as const;

export const organisationsRouter = createTRPCRouter({
  /** The signed-in member's own organisation and its latest events. */
  mine: protectedProcedure.query(async ({ ctx }) => {
    const [org] = await ctx.db.select().from(organisations).where(eq(organisations.ownerId, ctx.userId)).limit(1);
    if (!org) return null;
    const own = await ctx.db
      .select({ id: events.id, title: events.title, startDate: events.startDate, endDate: events.endDate, status: events.status })
      .from(events)
      .where(eq(events.organisationId, org.id))
      .orderBy(desc(events.createdAt))
      .limit(20);
    return { ...org, events: own };
  }),

  /** Registers the organisation, or changes it. Nothing here is public before an admin approves it. */
  save: protectedProcedure
    .input(
      z.object({
        name: line(160),
        kind: z.enum(ORGANISATION_KINDS),
        area: line(120),
        about: line(1500, 30),
        contactPerson: line(160),
        phone: z.string().trim().max(20),
        email: z.union([z.literal(''), z.string().trim().email().max(200)]),
        website: z.string().trim().max(500).regex(/^(https?:\/\/[^\s<>"]+)?$/),
        showContact: z.boolean(),
        consent: z.literal(true),
      })
    )
    .mutation(async ({ ctx, input: { consent, ...input } }) => {
      void consent;
      const phone = normalizeUaeWhatsapp(input.phone);
      if (!phone) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Enter a UAE mobile number, for example 050 123 4567.' });
      const limit = await checkRateLimit(`organisations:save:user:${ctx.userId}`, 10, 60 * 60);
      if (!limit.allowed) throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: 'Too many changes. Please try again later.' });
      const details = { ...input, phone, email: input.email || null, website: input.website || null };
      return ctx.db.transaction(async (tx) => {
        await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'organisation:' + input.name.toLowerCase()}))`);
        const [taken] = await tx
          .select({ id: organisations.id })
          .from(organisations)
          .where(and(sql`lower(${organisations.name}) = lower(${input.name})`, ne(organisations.ownerId, ctx.userId), ne(organisations.status, 'rejected')))
          .limit(1);
        if (taken) throw new TRPCError({ code: 'CONFLICT', message: 'An organisation with this name is registered already. Please contact us if it is yours.' });
        const [sameContact] = await tx
          .select({ id: organisations.id })
          .from(organisations)
          .where(and(or(eq(organisations.phone, phone), input.email ? sql`lower(${organisations.email}) = lower(${input.email})` : undefined), ne(organisations.ownerId, ctx.userId), ne(organisations.status, 'rejected')))
          .limit(1);
        if (sameContact) throw new TRPCError({ code: 'CONFLICT', message: 'This phone number or email is already registered for an organisation. Please contact us if it is yours.' });
        const updatedAt = new Date();
        const [org] = await tx.select({ id: organisations.id, status: organisations.status }).from(organisations).where(eq(organisations.ownerId, ctx.userId)).for('update');
        if (org) {
          await tx.update(organisations).set({ ...(org.status === 'approved' ? { changes: details } : { ...details, status: 'pending' }), note: null, updatedAt }).where(eq(organisations.id, org.id));
        } else {
          const slug = `${input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'organisation'}-${randomUUID().slice(0, 6)}`;
          // Sent twice by mistake: the first one is enough.
          await tx.insert(organisations).values({ ...details, ownerId: ctx.userId, slug, updatedAt }).onConflictDoNothing({ target: organisations.ownerId });
        }
        return { ok: true as const };
      });
    }),

  adminList: adminProcedure.input(z.object({ status: z.enum(STATUS) })).query(async ({ ctx, input }) => {
    const [items, groups] = await Promise.all([
      ctx.db
        .select({ org: organisations, owner: user.name, events: sql<number>`(select count(*) from events e where e.organisation_id = organisations.id)::int` })
        .from(organisations)
        .innerJoin(user, eq(user.id, organisations.ownerId))
        .where(eq(organisations.status, input.status))
        .orderBy(desc(organisations.updatedAt))
        .limit(300),
      ctx.db.select({ status: organisations.status, n: count() }).from(organisations).groupBy(organisations.status),
    ]);
    return { items, counts: Object.fromEntries(STATUS.map((s) => [s, groups.find((g) => g.status === s)?.n ?? 0])) as Record<(typeof STATUS)[number], number> };
  }),

  /** Takes an approved organisation off the website. Its events stay, without its name. */
  adminRemove: adminProcedure.input(z.object({ id: z.string().uuid(), note: z.string().trim().max(400).optional() })).mutation(async ({ ctx, input }) => {
    const [gone] = await ctx.db
      .update(organisations)
      .set({ status: 'rejected', changes: null, note: input.note || null, updatedAt: new Date() })
      .where(and(eq(organisations.id, input.id), eq(organisations.status, 'approved')))
      .returning({ name: organisations.name, ownerId: organisations.ownerId });
    if (!gone) throw new TRPCError({ code: 'NOT_FOUND', message: 'Organisation not found' });
    const [member] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, gone.ownerId)).limit(1);
    if (member) {
      await sendNotification(ctx.db, { memberId: member.id, type: 'message', title: `Removed from the website: ${gone.name}`.slice(0, 200), content: input.note || 'Please contact us if you have a question.', link: '/register-organisation' }).catch((err) => console.error('Organisation notice failed:', err instanceof Error ? err.message : 'unknown error'));
    }
    return { ok: true as const };
  }),
});
