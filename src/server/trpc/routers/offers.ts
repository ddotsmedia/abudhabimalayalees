import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { asc, desc, eq, sql } from 'drizzle-orm';
import { adminProcedure, createTRPCRouter, publicProcedure } from '@/server/trpc/trpc';
import { memberOffers, partnerRequests } from '@/server/db/schema';

const blank = (v: string | undefined) => v || null;
const fields = z.object({
  businessName: z.string().trim().min(2).max(160),
  offer: z.string().trim().min(3).max(200),
  details: z.string().trim().max(1000).optional().transform(blank),
  area: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^(\+?[0-9 ]{6,20})?$/, 'Check the phone number.').optional().transform(blank),
  website: z.string().trim().max(500).regex(/^(https:\/\/\S+)?$/, 'The website must start with https://').optional().transform(blank),
  validUntil: z.string().trim().regex(/^(\d{4}-\d{2}-\d{2})?$/).optional().transform(blank),
  isPublished: z.boolean(),
});

export const offersRouter = createTRPCRouter({
  /** Our support partners. The offer, the conditions and the phone number are for admins only, so they are never selected here. */
  companies: publicProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({ name: memberOffers.businessName, area: memberOffers.area, website: memberOffers.website, type: partnerRequests.businessType })
      .from(memberOffers)
      .leftJoin(partnerRequests, eq(partnerRequests.offerId, memberOffers.id))
      .where(eq(memberOffers.isPublished, true))
      .orderBy(asc(sql`lower(${memberOffers.businessName})`), desc(memberOffers.createdAt))
      .limit(300);
    // One card for a company with two offers.
    return rows.filter((r, n) => rows.findIndex((x) => x.name.toLowerCase() === r.name.toLowerCase()) === n);
  }),
  adminList: adminProcedure.query(({ ctx }) => ctx.db.select().from(memberOffers).orderBy(desc(memberOffers.createdAt)).limit(500)),
  adminSave: adminProcedure.input(fields.extend({ id: z.string().uuid().optional() })).mutation(async ({ ctx, input }) => {
    const { id, ...values } = input;
    const [row] = id
      ? await ctx.db.update(memberOffers).set({ ...values, updatedAt: new Date() }).where(eq(memberOffers.id, id)).returning({ id: memberOffers.id })
      : await ctx.db.insert(memberOffers).values(values).returning({ id: memberOffers.id });
    if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Offer not found' });
    return row;
  }),
  adminDelete: adminProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    await ctx.db.delete(memberOffers).where(eq(memberOffers.id, input.id));
    return { ok: true as const };
  }),
});
