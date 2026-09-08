import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { renderToBuffer } from '@react-pdf/renderer';
import { createTRPCRouter, publicProcedure } from '@/server/trpc/trpc';
import { db } from '@/server/db';
import { businesses, businessReviews, certifications, products } from '@/server/db/schema';
import { ComparisonPdfDocument } from '@/lib/pdf/comparison-document';

// Business Directory Phase 13.1 — side-by-side business/product
// comparison. A genuinely new dedicated router, same "no existing
// namespace fits" precedent as `search`/`categories`/`pages`/`inquiries`
// (this is neither a single-business read like most of `businesses.ts`
// nor a buyer/supplier transaction like `quotes.ts`). See BLOCKERS.md
// for the reconciliation of this phase's own "Similar to Phase 6.4"
// framing — no such precedent exists anywhere in this project's history;
// built directly from tasks 1-5 below instead.
//
// Both procedures take 2-3 UUIDs and return one row per id, batched in
// a small fixed number of queries (never N+1 per-business round trips)
// — same "aggregate via `inArray` + group in memory" shape as
// `businesses.list`'s own `certificationAgg`/`productAgg`/`reviewAgg`
// subqueries, just keyed to 2-3 specific ids instead of a full paginated
// scan.

const MAX_CERTIFICATIONS_PER_BUSINESS = 5;
const MAX_KEY_PRODUCTS_PER_BUSINESS = 3;

// Extracted so `exportComparisonPdf` (deferred-items follow-up — "PDF
// export for comparison") can reuse the exact same batched-query shape
// `compareBusinesses` already established, rather than a second copy of
// this SQL. `isAuthed` is passed in rather than re-derived here since
// the two call sites resolve it differently (`ctx.session?.user` for
// the tRPC query below, plain `false` for the PDF — see that
// procedure's own comment on why contact info is never in the file).
async function buildComparisonRows(dbClient: typeof db, businessIds: string[], isAuthed: boolean) {
  const uniqueIds = Array.from(new Set(businessIds));

  const rows = await dbClient
    .select({
      id: businesses.id,
      name: businesses.name,
      logoUrl: businesses.logoUrl,
      category: businesses.category,
      area: businesses.area,
      emirate: businesses.emirate,
      foundedYear: businesses.foundedYear,
      supplierTypes: businesses.supplierTypes,
      // Contact fields — nulled out below for anonymous callers,
      // same `contactInfoVisible` gate as `businesses.getContactInfo`/
      // `toDetail`. `website`/`address`/`postalAddress` stay
      // ungated, same posture those two functions already establish.
      phone: businesses.phone,
      alternatePhone: businesses.alternatePhone,
      whatsapp: businesses.whatsapp,
      email: businesses.email,
      alternateEmail: businesses.alternateEmail,
      wechatId: businesses.wechatId,
      website: businesses.website,
      address: businesses.address,
      postalAddress: businesses.postalAddress,
    })
    .from(businesses)
    .where(and(inArray(businesses.id, uniqueIds), eq(businesses.status, 'published')));

  const businessMap = new Map(rows.map((r) => [r.id, r]));

  // Batched rating aggregate — one grouped query for every requested
  // business at once, approved reviews only, same filter
  // `getRatingSummary`/`getCredentialsSummary` already use.
  const reviewRows = uniqueIds.length
    ? await dbClient
        .select({
          businessId: businessReviews.businessId,
          avgRating: sql<number | null>`avg(${businessReviews.rating})`,
          total: sql<number>`count(*)`,
        })
        .from(businessReviews)
        .where(and(inArray(businessReviews.businessId, uniqueIds), eq(businessReviews.moderationStatus, 'approved')))
        .groupBy(businessReviews.businessId)
    : [];
  const reviewMap = new Map(reviewRows.map((r) => [r.businessId, r]));

  // Batched certification list — a real list (name/issuer/category),
  // not just a count, since the comparison UI actually lists them
  // (task 1's own "not just a count" instruction). Ordered the same
  // way `getCertifications`'s default sort already is (priority
  // ascending, then createdAt), then capped per business in memory
  // — `orderBy` here is over the whole result set, not per business,
  // but since it's a stable sort, filtering down to one business's
  // rows afterward preserves that business's own priority order.
  const certRows = uniqueIds.length
    ? await dbClient
        .select({
          id: certifications.id,
          businessId: certifications.businessId,
          name: certifications.name,
          issuer: certifications.issuer,
          category: certifications.certificateCategory,
        })
        .from(certifications)
        .where(inArray(certifications.businessId, uniqueIds))
        .orderBy(asc(certifications.displayPriority), asc(certifications.createdAt))
    : [];
  const certGrouped = new Map<string, typeof certRows>();
  for (const c of certRows) {
    const list = certGrouped.get(c.businessId) ?? [];
    if (list.length < MAX_CERTIFICATIONS_PER_BUSINESS) list.push(c);
    certGrouped.set(c.businessId, list);
  }

  // Batched key-products list — top few *active* products per
  // business, cheapest first. There is no single "business price"
  // field anywhere on this schema (task 5's own UI note) — ordering
  // by `unitPrice` ascending means the returned sample doubles as a
  // real, defensible source for a "price range" comparison row on
  // the client (min/max across these same returned products), rather
  // than inventing a stored price this table never had.
  const productRows = uniqueIds.length
    ? await dbClient
        .select({
          id: products.id,
          businessId: products.businessId,
          name: products.name,
          unitPrice: products.unitPrice,
          currency: products.currency,
        })
        .from(products)
        .where(and(inArray(products.businessId, uniqueIds), eq(products.isActive, true)))
        .orderBy(asc(products.unitPrice))
    : [];
  const productGrouped = new Map<string, typeof productRows>();
  for (const p of productRows) {
    const list = productGrouped.get(p.businessId) ?? [];
    if (list.length < MAX_KEY_PRODUCTS_PER_BUSINESS) list.push(p);
    productGrouped.set(p.businessId, list);
  }

  const currentYear = new Date().getFullYear();

  // Mapped over the caller's own requested order (not `uniqueIds`)
  // so the comparison UI's column order matches what the visitor
  // actually picked; throws NOT_FOUND per task 1's own spec the
  // moment any requested id didn't resolve to a published business.
  return businessIds.map((id) => {
    const b = businessMap.get(id);
    if (!b) throw new TRPCError({ code: 'NOT_FOUND', message: 'One or more businesses not found' });

    const review = reviewMap.get(id);
    const certs = certGrouped.get(id) ?? [];
    const keyProducts = productGrouped.get(id) ?? [];

    return {
      id: b.id,
      name: b.name,
      logoUrl: b.logoUrl,
      category: b.category,
      area: b.area,
      emirate: b.emirate,
      foundedYear: b.foundedYear,
      yearsInBusiness: b.foundedYear != null ? currentYear - b.foundedYear : null,
      supplierTypes: b.supplierTypes,
      avgRating: review?.avgRating != null ? Number(review.avgRating) : null,
      reviewCount: Number(review?.total ?? 0),
      certifications: certs,
      keyProducts,
      website: b.website,
      address: b.address,
      postalAddress: b.postalAddress,
      contactInfoVisible: isAuthed,
      phone: isAuthed ? b.phone : null,
      alternatePhone: isAuthed ? b.alternatePhone : null,
      whatsapp: isAuthed ? b.whatsapp : null,
      email: isAuthed ? b.email : null,
      alternateEmail: isAuthed ? b.alternateEmail : null,
      wechatId: isAuthed ? b.wechatId : null,
    };
  });
}

export const comparisonRouter = createTRPCRouter({
  // Task 1 — "comparison.compareBusinesses, public, 2-3 business UUIDs."
  // Public procedure — an anonymous visitor comparing businesses is
  // exactly the same use case `businesses.list`/`getById` already serve
  // publicly, just for several businesses at once. Only published
  // businesses are comparable (same `status: 'published'` gate `list`/
  // `getById` already enforce) — an unpublished draft has no business
  // being surfaced to a random comparison URL.
  compareBusinesses: publicProcedure
    .input(z.object({ businessIds: z.array(z.string().uuid()).min(2).max(3) }))
    .query(async ({ ctx, input }) => buildComparisonRows(ctx.db, input.businessIds, !!ctx.session?.user)),

  // Deferred-items follow-up — "PDF export for comparison." Reuses
  // `buildComparisonRows` wholesale rather than a second query path, so
  // the PDF's data can never drift from what the on-screen table shows.
  // Contact info is deliberately never included (`isAuthed: false`
  // always, regardless of the actual caller's session) — a downloaded
  // file persists on the visitor's disk indefinitely and could be
  // reshared outside the gate `compareBusinesses`'s own
  // `contactInfoVisible` enforces on every page load; the PDF's
  // "Contact" row instead points back to each business's own profile
  // page, same posture `business-comparison-view.tsx`'s "Sign in to
  // view" link already uses for a signed-out visitor.
  exportComparisonPdf: publicProcedure
    .input(z.object({ businessIds: z.array(z.string().uuid()).min(2).max(3) }))
    .query(async ({ input }) => {
      const rows = await buildComparisonRows(db, input.businessIds, false);
      const buffer = await renderToBuffer(ComparisonPdfDocument({ businesses: rows }));
      return { filename: 'business-comparison.pdf', mimeType: 'application/pdf', content: buffer.toString('base64'), encoding: 'base64' as const };
    }),

  // Task's own "comparison.compareProducts" (named to match this
  // router's own convention, alongside `compareBusinesses` above).
  // Public, same posture as `businesses.getProducts` — a product
  // listing is already public, comparing a few of them is not a more
  // sensitive operation. Only active products belonging to a published
  // business are comparable, same gate `getProducts` itself already
  // applies.
  compareProducts: publicProcedure
    .input(z.object({ productIds: z.array(z.string().uuid()).min(2).max(3) }))
    .query(async ({ ctx, input }) => {
      const uniqueIds = Array.from(new Set(input.productIds));

      const rows = await ctx.db
        .select({
          id: products.id,
          name: products.name,
          unitPrice: products.unitPrice,
          currency: products.currency,
          minOrderQuantity: products.minOrderQuantity,
          moqUnit: products.moqUnit,
          leadTimeDays: products.leadTimeDays,
          businessId: businesses.id,
          businessName: businesses.name,
        })
        .from(products)
        .innerJoin(businesses, eq(businesses.id, products.businessId))
        .where(and(inArray(products.id, uniqueIds), eq(products.isActive, true), eq(businesses.status, 'published')));

      const productMap = new Map(rows.map((r) => [r.id, r]));

      return input.productIds.map((id) => {
        const p = productMap.get(id);
        if (!p) throw new TRPCError({ code: 'NOT_FOUND', message: 'One or more products not found' });

        return {
          id: p.id,
          name: p.name,
          unitPrice: p.unitPrice,
          currency: p.currency,
          minOrderQuantity: p.minOrderQuantity,
          moqUnit: p.moqUnit,
          leadTimeDays: p.leadTimeDays,
          business: { id: p.businessId, name: p.businessName },
        };
      });
    }),
});
