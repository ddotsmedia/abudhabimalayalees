import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { desc, eq, inArray } from 'drizzle-orm';
import { createTRPCRouter, protectedProcedure } from '@/server/trpc/trpc';
import { db } from '@/server/db';
import { quoteRequests, quotes, products, businesses, members } from '@/server/db/schema';
import { QUOTE_URGENCY_VALUES } from '@/server/db/schema/enums';

// Business Directory Phase 9.2 — quote comparison tool for the B2B
// product catalog (Business Directory Phase 9.1). The brief points to
// "Phase 5.1" as a precedent, but no such phase, table, or router
// exists anywhere in this codebase (confirmed against `root.ts` and a
// grep across every schema file before writing anything — the only
// "quote" hits anywhere were unrelated prose like "realistically
// quotes MOQ in"). Used `booking.ts` (Business Directory Phase 2.2/2.3)
// as the real structural precedent instead — it's the closest existing
// analog for a multi-party request-to-response-to-accept flow with
// notifications — and this is a genuinely new dedicated router for the
// same reason `booking.ts` itself was: no `buyer` namespace exists
// anywhere, and this doesn't belong folded into `businesses`/`members`
// any more than booking did. The task's own `buyer.requestQuote`/
// `buyer.compareQuotes` are implemented here as `quotes.requestQuote`/
// `quotes.compareQuotes`; `business.respondToQuote` is implemented on
// the real `businesses` router instead (see that router's own comment
// on the mutation), matching every prior phase's "business.X to
// businesses.X" reconciliation. See BLOCKERS.md #154 for the full
// write-up.

// Same "resolve members.id from ctx.userId, throw if no profile"
// pattern `booking.ts`'s own procedures use inline — a `members` row is
// a real profile, not automatically created for every auth user.
async function resolveBuyerMemberId(userId: string): Promise<string> {
  const [me] = await db.select({ id: members.id }).from(members).where(eq(members.userId, userId)).limit(1);
  if (!me) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Complete your member profile before requesting a quote.' });
  return me.id;
}

export const quotesRouter = createTRPCRouter({
  // Task 2 — "buyer.requestQuote (send quote request to product's
  // business)." The request targets the product itself (task 1's own
  // literal `product_id` FK) — the owning business is resolved from
  // the product when a supplier responds, not stored redundantly here.
  requestQuote: protectedProcedure
    .input(
      z.object({
        productId: z.string().uuid(),
        quantity: z.number().int().min(1),
        urgency: z.enum(QUOTE_URGENCY_VALUES).default('standard'),
        notes: z.string().trim().max(2000).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const buyerMemberId = await resolveBuyerMemberId(ctx.userId);

      const [product] = await ctx.db
        .select({ id: products.id, isActive: products.isActive })
        .from(products)
        .where(eq(products.id, input.productId))
        .limit(1);
      if (!product || !product.isActive) throw new TRPCError({ code: 'NOT_FOUND', message: 'Product not found' });

      const [created] = await ctx.db
        .insert(quoteRequests)
        .values({
          productId: input.productId,
          buyerMemberId,
          quantity: input.quantity,
          urgency: input.urgency,
          notes: input.notes || null,
        })
        .returning();

      return created;
    }),

  // Unbriefed but necessary: task 3's own "buyer dashboard shows My
  // Quote Requests (pending/received/accepted)" needs a real query —
  // nothing in the brief's own procedure list returns a list. There's
  // no status column on `quote_requests` (see that table's own header
  // comment) — the three buckets are derived per request from whether
  // any quote exists and whether one is accepted, computed here rather
  // than stored.
  getMyQuoteRequests: protectedProcedure.query(async ({ ctx }) => {
    const [me] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
    if (!me) return [];

    const requests = await ctx.db
      .select({
        id: quoteRequests.id,
        productId: quoteRequests.productId,
        productName: products.name,
        businessId: products.businessId,
        businessName: businesses.name,
        quantity: quoteRequests.quantity,
        urgency: quoteRequests.urgency,
        notes: quoteRequests.notes,
        createdAt: quoteRequests.createdAt,
      })
      .from(quoteRequests)
      .innerJoin(products, eq(products.id, quoteRequests.productId))
      .innerJoin(businesses, eq(businesses.id, products.businessId))
      .where(eq(quoteRequests.buyerMemberId, me.id))
      .orderBy(desc(quoteRequests.createdAt));

    if (requests.length === 0) return [];

    const quoteRows = await ctx.db
      .select({
        id: quotes.id,
        quoteRequestId: quotes.quoteRequestId,
        supplierId: quotes.supplierId,
        supplierName: businesses.name,
        unitPrice: quotes.unitPrice,
        totalPrice: quotes.totalPrice,
        validityDays: quotes.validityDays,
        paymentTerms: quotes.paymentTerms,
        deliveryTimeDays: quotes.deliveryTimeDays,
        isAccepted: quotes.isAccepted,
        createdAt: quotes.createdAt,
      })
      .from(quotes)
      .innerJoin(businesses, eq(businesses.id, quotes.supplierId))
      .where(
        inArray(
          quotes.quoteRequestId,
          requests.map((r) => r.id)
        )
      )
      .orderBy(desc(quotes.createdAt));

    return requests.map((r) => {
      const requestQuotes = quoteRows.filter((q) => q.quoteRequestId === r.id);
      const status: 'pending' | 'received' | 'accepted' = requestQuotes.some((q) => q.isAccepted)
        ? 'accepted'
        : requestQuotes.length > 0
          ? 'received'
          : 'pending';
      return { ...r, status, quotes: requestQuotes };
    });
  }),

  // Task 2 — "buyer.compareQuotes (takes quote_ids, returns
  // side-by-side comparison)." Input is 2-3 quote ids (task 3's own
  // "compare 2-3 quotes side-by-side" — validated as a count, not
  // hard-blocked at exactly 2). Every quote must belong to a
  // quote_request whose buyerMemberId is the calling member — a buyer
  // must only ever be able to compare their OWN quote requests' quotes.
  compareQuotes: protectedProcedure
    .input(z.object({ quoteIds: z.array(z.string().uuid()).min(2).max(3) }))
    .query(async ({ ctx, input }) => {
      const buyerMemberId = await resolveBuyerMemberId(ctx.userId);

      const rows = await ctx.db
        .select({
          id: quotes.id,
          quoteRequestId: quotes.quoteRequestId,
          requestBuyerMemberId: quoteRequests.buyerMemberId,
          supplierId: quotes.supplierId,
          supplierName: businesses.name,
          productName: products.name,
          unitPrice: quotes.unitPrice,
          totalPrice: quotes.totalPrice,
          validityDays: quotes.validityDays,
          paymentTerms: quotes.paymentTerms,
          deliveryTimeDays: quotes.deliveryTimeDays,
          isAccepted: quotes.isAccepted,
          createdAt: quotes.createdAt,
        })
        .from(quotes)
        .innerJoin(quoteRequests, eq(quoteRequests.id, quotes.quoteRequestId))
        .innerJoin(businesses, eq(businesses.id, quotes.supplierId))
        .innerJoin(products, eq(products.id, quoteRequests.productId))
        .where(inArray(quotes.id, input.quoteIds));

      if (rows.length !== input.quoteIds.length) throw new TRPCError({ code: 'NOT_FOUND', message: 'One or more quotes not found' });
      if (rows.some((r) => r.requestBuyerMemberId !== buyerMemberId)) throw new TRPCError({ code: 'FORBIDDEN' });

      return rows.map((r) => ({
        id: r.id,
        quoteRequestId: r.quoteRequestId,
        supplierId: r.supplierId,
        supplierName: r.supplierName,
        productName: r.productName,
        unitPrice: r.unitPrice,
        totalPrice: r.totalPrice,
        validityDays: r.validityDays,
        paymentTerms: r.paymentTerms,
        deliveryTimeDays: r.deliveryTimeDays,
        isAccepted: r.isAccepted,
        createdAt: r.createdAt,
      }));
    }),

  // Unbriefed but necessary: task 3's compare view implies an accept
  // action the brief's own procedure list never names. Accepting one
  // quote does nothing to sibling quotes on the same request —
  // simplest correct behavior, no rejection-cascade the brief never
  // asked for (see quotes.ts's own header comment).
  acceptQuote: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const buyerMemberId = await resolveBuyerMemberId(ctx.userId);

      const [row] = await ctx.db
        .select({ quoteRequestId: quotes.quoteRequestId })
        .from(quotes)
        .where(eq(quotes.id, input.id))
        .limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Quote not found' });

      const [request] = await ctx.db
        .select({ buyerMemberId: quoteRequests.buyerMemberId })
        .from(quoteRequests)
        .where(eq(quoteRequests.id, row.quoteRequestId))
        .limit(1);
      if (!request || request.buyerMemberId !== buyerMemberId) throw new TRPCError({ code: 'FORBIDDEN' });

      const [updated] = await ctx.db.update(quotes).set({ isAccepted: true }).where(eq(quotes.id, input.id)).returning();
      return updated;
    }),
});
