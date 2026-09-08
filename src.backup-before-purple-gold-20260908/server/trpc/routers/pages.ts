import { z } from 'zod';
import { and, asc, count, desc, eq, exists, inArray, or, sql } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure } from '@/server/trpc/trpc';
import { db } from '@/server/db';
import { businesses, industries, products, productCategories, businessReviews, quoteRequests } from '@/server/db/schema';
import { BUSINESS_CATEGORY_VALUES } from '@/server/db/schema/enums';

type BusinessCategoryValue = (typeof BUSINESS_CATEGORY_VALUES)[number];

// Business Directory Phase 10.4 -- a genuinely new dedicated router,
// same "no existing namespace fits" precedent as `search`/`categories`/
// `quotes`. Task 1's own "pages.getIndustryPage" is implemented
// literally as `pages.getIndustryPage` (unlike several prior phases'
// own brief-vs-real-namespace reconciliations, this one names an
// actual, sensible new router). Each `industries` row (see that
// schema's own header comment) blends up to three independent signals
// -- `businesses.category`, the Business Directory Phase 10.2 product
// taxonomy, and Phase 8.2 supplier types -- an OR across whichever
// apply to that industry.
const FEATURED_BUSINESSES_LIMIT = 12;
const POPULAR_PRODUCTS_LIMIT = 12;

// Same "reuse the declared enum order via an explicit rank" reasoning
// as businesses.ts's own VERIFICATION_LEVEL_WEIGHT_SQL and search.ts's
// own duplicate of it -- kept as a third, separate literal here rather
// than importing either (neither export it).
const VERIFICATION_LEVEL_WEIGHT_SQL = sql`(case ${businesses.verificationLevel}
  when 'premium' then 3
  when 'advanced' then 2
  when 'basic' then 1
  else 0
end)`;

async function fetchCategoryTree(dbClient: typeof db) {
  return dbClient
    .select({ id: productCategories.id, name: productCategories.name, slug: productCategories.slug, parentId: productCategories.parentId, level: productCategories.level })
    .from(productCategories);
}

function buildDescendantIndex(rows: Awaited<ReturnType<typeof fetchCategoryTree>>) {
  const childrenByParent = new Map<string, string[]>();
  for (const r of rows) {
    if (!r.parentId) continue;
    const list = childrenByParent.get(r.parentId) ?? [];
    list.push(r.id);
    childrenByParent.set(r.parentId, list);
  }
  return function descendants(rootId: string): string[] {
    const collected = new Set<string>();
    const stack = [rootId];
    while (stack.length > 0) {
      const id = stack.pop()!;
      if (collected.has(id)) continue;
      collected.add(id);
      for (const childId of childrenByParent.get(id) ?? []) stack.push(childId);
    }
    return [...collected];
  };
}

// A business matches an industry if ANY configured signal matches --
// see industries.ts's own header comment. Every real seeded row has at
// least one non-empty signal, so this always returns a real condition,
// never an empty `or()`.
function buildMatchCondition(
  dbClient: typeof db,
  industry: { businessCategories: string[]; supplierTypes: string[] },
  productCategoryIds: string[]
) {
  const parts = [];
  if (industry.businessCategories.length > 0) {
    parts.push(inArray(businesses.category, industry.businessCategories as BusinessCategoryValue[]));
  }
  if (industry.supplierTypes.length > 0) {
    parts.push(or(...industry.supplierTypes.map((t) => sql`${businesses.supplierTypes} @> ${JSON.stringify([t])}::jsonb`))!);
  }
  if (productCategoryIds.length > 0) {
    parts.push(
      exists(
        dbClient
          .select({ id: products.id })
          .from(products)
          .where(and(eq(products.businessId, businesses.id), eq(products.isActive, true), inArray(products.categoryId, productCategoryIds)))
      )
    );
  }
  return or(...parts)!;
}

async function resolveProductCategoryIds(dbClient: typeof db, slugs: string[]): Promise<string[]> {
  if (slugs.length === 0) return [];
  const rows = await fetchCategoryTree(dbClient);
  const descendants = buildDescendantIndex(rows);
  const matched = rows.filter((r) => slugs.includes(r.slug)).map((r) => r.id);
  return [...new Set(matched.flatMap((id) => descendants(id)))];
}

// Task 3's own "search filtered to that industry, pre-filled" --
// resolved to whichever *existing* filtered view actually supports
// this industry's primary signal, rather than a fourth reimplementation
// of business filtering. Product-taxonomy-anchored industries (building
// materials, manufacturing, automotive) get Business Directory Phase
// 10.3's `/business-directory/search` (the only surface that
// understands `product_categories` slugs, plus supplier type); purely
// `businessCategoryEnum`-anchored industries (healthcare, retail) get
// the main `/business-directory` grid instead, since `search.
// advancedSearch` has no `businesses.category` filter at all and
// adding one was out of this phase's own scope.
function buildSearchHref(industry: { businessCategories: string[]; productCategorySlugs: string[]; supplierTypes: string[] }): string {
  if (industry.productCategorySlugs.length > 0) {
    const params = new URLSearchParams();
    params.set('category', industry.productCategorySlugs.join(','));
    if (industry.supplierTypes.length > 0) params.set('supplier_type', industry.supplierTypes.join(','));
    return `/business-directory/search?${params.toString()}`;
  }
  if (industry.businessCategories.length > 0) {
    return `/business-directory?category=${industry.businessCategories[0]}`;
  }
  return '/business-directory';
}

export const pagesRouter = createTRPCRouter({
  // Task 4's "/industries (list all)" entry point.
  listIndustries: publicProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.select().from(industries).orderBy(asc(industries.displayOrder));
    return Promise.all(
      rows.map(async (industry) => {
        const productCategoryIds = await resolveProductCategoryIds(ctx.db, industry.productCategorySlugs);
        const where = and(eq(businesses.status, 'published'), buildMatchCondition(ctx.db, industry, productCategoryIds));
        const [row] = await ctx.db.select({ total: count() }).from(businesses).where(where);
        return {
          slug: industry.slug,
          name: industry.name,
          description: industry.description,
          heroImageUrl: industry.heroImageUrl,
          businessCount: row?.total ?? 0,
        };
      })
    );
  }),

  getIndustryPage: publicProcedure.input(z.object({ industrySlug: z.string().trim().min(1).max(160) })).query(async ({ ctx, input }) => {
    const [industry] = await ctx.db.select().from(industries).where(eq(industries.slug, input.industrySlug)).limit(1);
    if (!industry) return null;

    const productCategoryIds = await resolveProductCategoryIds(ctx.db, industry.productCategorySlugs);
    const where = and(eq(businesses.status, 'published'), buildMatchCondition(ctx.db, industry, productCategoryIds));

    const reviewAgg = ctx.db
      .select({
        businessId: businessReviews.businessId,
        avgRating: sql<number | null>`avg(${businessReviews.rating})`.as('avg_rating'),
        total: count().as('review_total'),
      })
      .from(businessReviews)
      .where(eq(businessReviews.moderationStatus, 'approved'))
      .groupBy(businessReviews.businessId)
      .as('review_agg');

    const productAgg = ctx.db
      .select({ businessId: products.businessId, total: count().as('product_total') })
      .from(products)
      .where(eq(products.isActive, true))
      .groupBy(products.businessId)
      .as('product_agg');

    // Task 3's "featured verified businesses (carousel)" -- same
    // isFeatured -> verification-tier -> rating ranking as
    // `businesses.list`/`search.advancedSearch` use elsewhere in this
    // app, capped for a carousel rather than fully paginated.
    const featuredBusinessesRows = await ctx.db
      .select({
        id: businesses.id,
        name: businesses.name,
        logoUrl: businesses.logoUrl,
        category: businesses.category,
        area: businesses.area,
        emirate: businesses.emirate,
        isFeatured: businesses.isFeatured,
        reviewBadges: businesses.reviewBadges,
        verificationLevel: businesses.verificationLevel,
        supplierTypes: businesses.supplierTypes,
        foundedYear: businesses.foundedYear,
        employeeCount: businesses.employeeCount,
        productCount: sql<number>`coalesce(${productAgg.total}, 0)`,
        avgRating: reviewAgg.avgRating,
        reviewCount: sql<number>`coalesce(${reviewAgg.total}, 0)`,
      })
      .from(businesses)
      .leftJoin(reviewAgg, eq(reviewAgg.businessId, businesses.id))
      .leftJoin(productAgg, eq(productAgg.businessId, businesses.id))
      .where(where)
      .orderBy(desc(businesses.isFeatured), desc(VERIFICATION_LEVEL_WEIGHT_SQL), desc(sql`coalesce(${reviewAgg.avgRating}, 0)`), asc(businesses.name))
      .limit(FEATURED_BUSINESSES_LIMIT);

    const [{ total: businessCount }] = await ctx.db.select({ total: count() }).from(businesses).where(where);
    const [{ total: productCountRow }] = await ctx.db
      .select({ total: count() })
      .from(products)
      .innerJoin(businesses, eq(businesses.id, products.businessId))
      .where(and(eq(products.isActive, true), where));

    // Task 1's "popular products" -- no view/inquiry counter exists on
    // `products` itself (checked before writing this; Phase 2.1's own
    // `inquiryCount` lives on `services`, a different table). The one
    // real demand signal this schema has for a product is Business
    // Directory Phase 9.2's `quote_requests` -- ranked by that count,
    // newest as the tiebreak for products with none yet. Scoped to
    // this industry's own product-category ids when it has any
    // (building materials/manufacturing/automotive) so a business that
    // only matched via `businessCategories`/`supplierTypes` doesn't
    // surface unrelated products; industries with no product-category
    // signal (healthcare/retail) show any active product from a
    // matched business instead.
    const quoteAgg = ctx.db
      .select({ productId: quoteRequests.productId, total: count().as('quote_total') })
      .from(quoteRequests)
      .groupBy(quoteRequests.productId)
      .as('quote_agg');

    const popularProductsConditions = [eq(products.isActive, true), where];
    if (productCategoryIds.length > 0) popularProductsConditions.push(inArray(products.categoryId, productCategoryIds));

    const popularProductsRows = await ctx.db
      .select({
        id: products.id,
        businessId: products.businessId,
        businessName: businesses.name,
        name: products.name,
        sku: products.sku,
        description: products.description,
        category: products.category,
        categoryId: products.categoryId,
        unitPrice: products.unitPrice,
        currency: products.currency,
        minOrderQuantity: products.minOrderQuantity,
        moqUnit: products.moqUnit,
        leadTimeDays: products.leadTimeDays,
        productPhotos: products.productPhotos,
        quoteRequestCount: sql<number>`coalesce(${quoteAgg.total}, 0)`,
      })
      .from(products)
      .innerJoin(businesses, eq(businesses.id, products.businessId))
      .leftJoin(quoteAgg, eq(quoteAgg.productId, products.id))
      .where(and(...popularProductsConditions))
      .orderBy(desc(sql`coalesce(${quoteAgg.total}, 0)`), desc(products.createdAt))
      .limit(POPULAR_PRODUCTS_LIMIT);

    // Task 1's "category breakdown." When this industry is anchored on
    // the product taxonomy, a real Level 2 breakdown under its Level 1
    // anchor(s) -- also task 3's own "popular categories grid." When
    // it isn't (healthcare/retail have no product-category signal at
    // all), falls back to a real emirate breakdown of matched
    // businesses instead of fabricating categories that don't exist
    // for this industry -- a genuinely different, still-real
    // breakdown, not a blank section.
    let categoryBreakdown:
      | { type: 'product_category'; items: { name: string; slug: string; count: number }[] }
      | { type: 'emirate'; items: { name: string; count: number }[] };

    if (industry.productCategorySlugs.length > 0) {
      const allCategoryRows = await fetchCategoryTree(ctx.db);
      const descendants = buildDescendantIndex(allCategoryRows);
      const l1Rows = allCategoryRows.filter((r) => industry.productCategorySlugs.includes(r.slug));
      const l2Rows = allCategoryRows.filter((r) => l1Rows.some((l1) => l1.id === r.parentId));
      const items = await Promise.all(
        l2Rows.map(async (l2) => {
          const ids = descendants(l2.id);
          const [row] = await ctx.db
            .select({ total: count() })
            .from(products)
            .innerJoin(businesses, eq(businesses.id, products.businessId))
            .where(and(eq(products.isActive, true), inArray(products.categoryId, ids), where));
          return { name: l2.name, slug: l2.slug, count: row?.total ?? 0 };
        })
      );
      categoryBreakdown = { type: 'product_category', items: items.sort((a, b) => b.count - a.count) };
    } else {
      const emirateRows = await ctx.db.select({ emirate: businesses.emirate, total: count() }).from(businesses).where(where).groupBy(businesses.emirate);
      categoryBreakdown = {
        type: 'emirate',
        items: emirateRows.map((r) => ({ name: r.emirate, count: Number(r.total) })).sort((a, b) => b.count - a.count),
      };
    }

    return {
      industry: { slug: industry.slug, name: industry.name, description: industry.description, heroImageUrl: industry.heroImageUrl },
      stats: { businessCount, productCount: Number(productCountRow) },
      featuredBusinesses: featuredBusinessesRows.map((r) => ({
        ...r,
        productCount: Number(r.productCount),
        avgRating: r.avgRating != null ? Number(r.avgRating) : null,
        reviewCount: Number(r.reviewCount),
      })),
      popularProducts: popularProductsRows.map((r) => ({ ...r, quoteRequestCount: Number(r.quoteRequestCount) })),
      categoryBreakdown,
      searchHref: buildSearchHref(industry),
    };
  }),
});
