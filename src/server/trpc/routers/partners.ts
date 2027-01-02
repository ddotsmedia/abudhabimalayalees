import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, asc, count, desc, eq, inArray, sql, or } from 'drizzle-orm';
import { adminProcedure, createTRPCRouter, publicProcedure } from '@/server/trpc/trpc';
import { memberOffers, partnerRequests } from '@/server/db/schema';
import { checkRateLimit } from '@/lib/rate-limit';
import { normalizeUaeWhatsapp } from '@/lib/llh-validation';

const line = (max: number, min = 2) => z.string().trim().min(min).max(max).regex(/^[^<>]*$/, 'Please leave out the signs < and >.');
const STATUS = ['pending', 'contacted', 'approved', 'rejected'] as const;

export const partnersRouter = createTRPCRouter({
  /** A company asks to take part. Nothing is public: an admin calls first. */
  request: publicProcedure
    .input(
      z.object({
        companyName: line(160),
        businessType: line(120),
        area: line(120),
        contactPerson: line(160),
        phone: z.string().trim().max(20),
        email: z.union([z.literal(''), z.string().trim().email().max(200)]).optional(),
        website: z.string().trim().max(500).regex(/^(https?:\/\/[^\s<>"]+)?$/).optional(),
        program: z.enum(['members', 'card', 'both']),
        offer: line(200, 3),
        details: z.string().trim().max(900).regex(/^[^<>]*$/).optional(),
        consent: z.literal(true),
      })
    )
    .mutation(async ({ ctx, input: { consent, ...input } }) => {
      void consent;
      const phone = normalizeUaeWhatsapp(input.phone);
      if (!phone) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Enter a UAE mobile number, for example 050 123 4567.' });
      const limit = await checkRateLimit(`partners:request:ip:${ctx.clientIp}`, 5, 60 * 60);
      if (!limit.allowed) throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: 'Too many requests. Please try again later.' });
      return ctx.db.transaction(async (tx) => {
        await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'partner:' + phone}))`);
        const [open] = await tx
          .select({ phone: partnerRequests.phone, companyName: partnerRequests.companyName })
          .from(partnerRequests)
          .where(and(or(eq(partnerRequests.phone, phone), input.email ? sql`lower(${partnerRequests.email}) = lower(${input.email})` : undefined), inArray(partnerRequests.status, ['pending', 'contacted'])))
          .limit(1);
        // Sent twice by mistake: the first request is enough.
        if (open?.phone === phone && open.companyName.toLowerCase() === input.companyName.toLowerCase()) return { ok: true as const };
        if (open) throw new TRPCError({ code: 'CONFLICT', message: 'We already have a request with this phone number or email. We will contact you.' });
        await tx.insert(partnerRequests).values({ ...input, phone, email: input.email || null, website: input.website || null, details: input.details || null });
        return { ok: true as const };
      });
    }),

  adminList: adminProcedure.input(z.object({ status: z.enum(STATUS) })).query(async ({ ctx, input }) => {
    const [items, groups] = await Promise.all([
      ctx.db.select().from(partnerRequests).where(eq(partnerRequests.status, input.status)).orderBy(input.status === 'pending' ? asc(partnerRequests.createdAt) : desc(partnerRequests.updatedAt)).limit(300),
      ctx.db.select({ status: partnerRequests.status, n: count() }).from(partnerRequests).groupBy(partnerRequests.status),
    ]);
    return { items, counts: Object.fromEntries(STATUS.map((s) => [s, groups.find((g) => g.status === s)?.n ?? 0])) as Record<(typeof STATUS)[number], number> };
  }),

  adminMove: adminProcedure.input(z.object({ id: z.string().uuid(), to: z.enum(['pending', 'contacted', 'rejected']) })).mutation(async ({ ctx, input }) => {
    return ctx.db.transaction(async (tx) => {
      const [row] = await tx.select({ offerId: partnerRequests.offerId }).from(partnerRequests).where(eq(partnerRequests.id, input.id)).for('update');
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Request not found' });
      // No longer approved: the company leaves the public page. Its offer stays in Partner Offers, hidden.
      if (row.offerId) await tx.update(memberOffers).set({ isPublished: false, updatedAt: new Date() }).where(eq(memberOffers.id, row.offerId));
      await tx.update(partnerRequests).set({ status: input.to, updatedAt: new Date() }).where(eq(partnerRequests.id, input.id));
      return { ok: true as const };
    });
  }),

  /** Shows the company as a support partner. The agreed offer is kept for admins only. */
  adminApprove: adminProcedure
    .input(z.object({ id: z.string().uuid(), offer: line(200, 3), details: z.string().trim().max(1000).optional(), validUntil: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/).optional() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction(async (tx) => {
        const [row] = await tx.select().from(partnerRequests).where(eq(partnerRequests.id, input.id)).for('update');
        if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Request not found' });
        if (row.status === 'approved') throw new TRPCError({ code: 'CONFLICT', message: 'This company is approved already.' });
        const values = { businessName: row.companyName, offer: input.offer, details: input.details || null, area: row.area, phone: row.phone, website: row.website?.startsWith('https://') ? row.website : null, validUntil: input.validUntil || null, isPublished: true };
        const [updated] = row.offerId ? await tx.update(memberOffers).set({ ...values, updatedAt: new Date() }).where(eq(memberOffers.id, row.offerId)).returning({ id: memberOffers.id }) : [];
        const [offer] = updated ? [updated] : await tx.insert(memberOffers).values(values).returning({ id: memberOffers.id });
        await tx.update(partnerRequests).set({ status: 'approved', offerId: offer.id, updatedAt: new Date() }).where(eq(partnerRequests.id, input.id));
        return { ok: true as const };
      });
    }),

  /** Only a rejected request can be deleted. */
  adminDelete: adminProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const [gone] = await ctx.db.delete(partnerRequests).where(and(eq(partnerRequests.id, input.id), eq(partnerRequests.status, 'rejected'))).returning({ id: partnerRequests.id });
    if (!gone) throw new TRPCError({ code: 'NOT_FOUND', message: 'Request not found' });
    return { ok: true as const };
  }),
});
