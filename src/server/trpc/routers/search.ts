import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, asc, count, desc, eq, exists, gte, ilike, inArray, isNotNull, isNull, lte, or, sql } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, protectedProcedure } from '@/server/trpc/trpc';
import { db } from '@/server/db';
import { businesses, products, productCategories, businessReviews, savedSearches, searchQueryLog, featuredBusinesses, businessFavorites, searchHistory, jobs, members } from '@/server/db/schema';
import { UAE_EMIRATE_VALUES, SUPPLIER_TYPE_VALUES, BUSINESS_CATEGORY_VALUES } from '@/server/db/schema/enums';
import { AMENITY_VALUES } from '@/lib/business-amenities';
import { nowInUae, computeHoursStatus } from '@/lib/business-hours';
import { parseBusinessSearchQuery } from '@/lib/ai/business-search-parser';
import { enforceAiRateLimit } from '@/lib/ai-rate-limit';
import { logSearchAnalytics } from '@/lib/search-analytics';

// Advanced Business Directory Listing Page — task's own literal price
// bucket labels ($/$$/$$$/$$$$), bucketed off the cheapest active
// product's price (same "derive from products.unitPrice, no stored
// per-business price field" reasoning comparison.ts's own price-range
// display already established). Boundaries are a reasonable AED split
// for this app's own real product prices, not a brief-specified value.
const PRICE_RANGE_BUCKETS = { $: [0, 50], $$: [50, 150], $$$: [150, 400], $$$$: [400, Number.MAX_SAFE_INTEGER] } as const;
const PRICE_RANGE_VALUES = Object.keys(PRICE_RANGE_BUCKETS) as (keyof typeof PRICE_RANGE_BUCKETS)[];
const RATING_THRESHOLDS = [4.5, 4.0, 3.5] as const;

// Business Directory Phase 10.3 -- a genuinely new dedicated router,
// same "no existing namespace fits" precedent as `categories`/`quotes`/
// `booking`. Task 1's own "search.advancedSearch (takes category_id,
// emirate, supplier_type, search_query)" is reconciled against this
// schema's real shape: there is no `category_id` column anywhere on
// `businesses` (`businesses.category` is a single, unrelated top-level
// enum -- see `businesses.ts`'s own comment on why /business-directory's
// existing filter row keeps that separate from the Business Directory
// Phase 10.2 product taxonomy). The task's own worked example --
// "Steel Pipes in Dubai from Distributors" -- names an actual leaf of
// that taxonomy, and task 5's own shareable-URL example
// (`?category=steel&emirate=dubai&supplier_type=distributor`) is a
// slug, not a uuid -- so this procedure accepts `categorySlugs`
// (resolved to real ids server-side, same "id is an internal detail,
// slug is the public identifier" posture `emirateToSlug`/`slugify`
// already established for the emirate/city filters), then expands
// each to its full descendant subtree (any level; same walk
// `categories.getDescendantIds` already does) and matches via an
// EXISTS against `products`, the same pattern `businesses.list`'s own
// `search` filter and `businesses.getProducts`'s own `categoryIds`
// filter already established.
const PAGE_SIZE = 12;
// Same flat cap as classifieds-map.tsx's own `MAP_LISTINGS_LIMIT` -- a
// map view renders every matching pin at once rather than paginating.
const MAP_LISTINGS_LIMIT = 500;

// Advanced Business Directory Listing Page — task's own literal sort
// list adds 'trending'/'mostReviewed' to the pre-existing 4. "Closest"
// (task's own label) is the existing 'distance' sort, unchanged; "Most
// booked" is deliberately NOT added — no reservation/booking data
// exists for a general business the way service-bookings.ts's own
// data does for bookable services specifically, see BLOCKERS.md.
const SORT_VALUES = ['relevance', 'rating', 'newest', 'distance', 'trending', 'mostReviewed'] as const;

const advancedSearchInputSchema = z.object({
  page: z.number().int().min(1).default(1),
  searchQuery: z.string().trim().max(100).optional(),
  categorySlugs: z.array(z.string().trim().min(1).max(160)).max(20).optional(),
  emirate: z.enum(UAE_EMIRATE_VALUES).optional(),
  supplierTypes: z.array(z.enum(SUPPLIER_TYPE_VALUES)).max(SUPPLIER_TYPE_VALUES.length).optional(),
  sortBy: z.enum(SORT_VALUES).default('relevance'),
  // Distance sort needs the *viewer's* own coordinates -- nothing in
  // this schema stores that (no accounts-level location anywhere).
  // Optional: sortBy:'distance' silently degrades to the default
  // relevance ordering when omitted, same "inert until the missing
  // input shows up" precedent as Registration Phase 7.2's Google
  // Places key.
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  // Advanced Business Directory Listing Page additions:
  // Separate from `categorySlugs` above -- that's the product taxonomy
  // (Business Directory Phase 10.2), this is `businesses.category`
  // itself (the "single, unrelated top-level enum" this file's own
  // header comment already distinguishes). Added specifically so
  // `parseNaturalLanguageQuery`'s AI-parsed category (which only ever
  // sees this fixed, stable enum, not the product-category tree) has a
  // real column to filter against.
  category: z.enum(BUSINESS_CATEGORY_VALUES).optional(),
  minRating: z.union([z.literal(4.5), z.literal(4.0), z.literal(3.5)]).optional(),
  priceRange: z.enum(PRICE_RANGE_VALUES as [string, ...string[]]).optional(),
  amenities: z.array(z.enum(AMENITY_VALUES)).max(AMENITY_VALUES.length).optional(),
  openNow: z.boolean().optional(),
  verifiedOnly: z.boolean().optional(),
  // Bounding-box radius filter (task's own "Draw radius tool ...
  // within 5km/10km") -- a plain lat/lng + km radius the client already
  // has from `lat`/`lng` above; degrades the same way distance sort
  // does when coordinates are unavailable.
  radiusKm: z.union([z.literal(5), z.literal(10), z.literal(20)]).optional(),
});
type AdvancedSearchInput = z.infer<typeof advancedSearchInputSchema>;

const advancedSearchFiltersSchema = z.object({
  searchQuery: z.string().trim().max(100).optional(),
  categorySlugs: z.array(z.string()).optional(),
  emirate: z.enum(UAE_EMIRATE_VALUES).optional(),
  supplierTypes: z.array(z.enum(SUPPLIER_TYPE_VALUES)).optional(),
  sortBy: z.enum(SORT_VALUES).optional(),
  category: z.string().optional(),
  minRating: z.number().optional(),
  priceRange: z.string().optional(),
  amenities: z.array(z.string()).optional(),
  openNow: z.boolean().optional(),
  verifiedOnly: z.boolean().optional(),
});

const MAX_SAVED_SEARCHES_PER_USER = 20;
// Deferred-items follow-up -- "cross-device search history sync." A
// rolling window per user, same cap shape as MAX_SAVED_SEARCHES_PER_USER
// but auto-trimmed (oldest deleted past the cap) rather than blocking
// new inserts the way saveSearch's own BAD_REQUEST does -- history is
// an automatic log, not something the user explicitly curates one slot
// at a time.
const MAX_SEARCH_HISTORY_PER_USER = 20;
// Distinguishes this router's own rows in the shared `saved_searches`
// table from Classifieds Phase 8's pre-existing ones -- see that
// schema's own `scope` column comment.
const SCOPE = 'business_directory';

// Same "reuse the declared enum order via an explicit rank, don't
// trust Postgres's implicit one" reasoning as businesses.ts's own
// VERIFICATION_LEVEL_WEIGHT_SQL -- kept as a second, separate literal
// here rather than importing that file's private constant (it isn't
// exported, and this is the only other place this weighting is used).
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

// Shared by the main query and every facet count below -- `skip*`
// drops exactly one dimension so a facet can answer "how many results
// if every *other* current filter still applied, plus this option,"
// standard faceted-search semantics.
function ratingAtLeastCondition(dbClient: typeof db, threshold: number) {
  return exists(
    dbClient
      .select({ businessId: businessReviews.businessId })
      .from(businessReviews)
      .where(eq(businessReviews.businessId, businesses.id))
      .groupBy(businessReviews.businessId)
      .having(sql`avg(${businessReviews.rating}) >= ${threshold}`)
  );
}

// Task's own card-level "Price range indicator." Same bucket boundaries
// as `PRICE_RANGE_BUCKETS`/`priceRangeCondition` above -- one source of
// truth for what "$$" means, whether it's the filter or the card badge.
function bucketForPrice(min: number | null): (typeof PRICE_RANGE_VALUES)[number] | null {
  if (min == null) return null;
  for (const range of PRICE_RANGE_VALUES) {
    const [lo, hi] = PRICE_RANGE_BUCKETS[range];
    if (min >= lo && min <= hi) return range;
  }
  return null;
}

function priceRangeCondition(dbClient: typeof db, range: string) {
  const bucket = PRICE_RANGE_BUCKETS[range as keyof typeof PRICE_RANGE_BUCKETS];
  if (!bucket) return undefined;
  const [min, max] = bucket;
  return exists(
    dbClient
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.businessId, businesses.id), eq(products.isActive, true), gte(products.unitPrice, String(min)), lte(products.unitPrice, String(max))))
  );
}

// Same "compute UAE-local wall-clock time once in JS, never diff two
// stored timestamps" reasoning as business-hours.ts's own comment (this
// VPS's Postgres session runs in a non-UTC timezone against timezone-
// naive columns elsewhere, a real documented bug class — see
// BLOCKERS.md #229/#231). `nowInUae()` is computed once per request and
// passed in as plain bound literals, not re-derived from `now()`
// inside SQL.
function openNowCondition(dayKey: string, minutes: number) {
  return sql`exists (
    select 1 from jsonb_array_elements(coalesce(${businesses.structuredHours}->${dayKey}, '[]'::jsonb)) as r
    where (split_part(r->>'open', ':', 1)::int * 60 + split_part(r->>'open', ':', 2)::int) <= ${minutes}
      and (split_part(r->>'close', ':', 1)::int * 60 + split_part(r->>'close', ':', 2)::int) > ${minutes}
  )`;
}

function buildConditions(
  dbClient: typeof db,
  input: AdvancedSearchInput,
  opts: { skipEmirate?: boolean; skipSupplierTypes?: boolean; skipSearch?: boolean; skipAmenities?: boolean; skipMinRating?: boolean; skipPriceRange?: boolean; skipOpenNow?: boolean; skipVerifiedOnly?: boolean; skipCategory?: boolean } = {}
) {
  const conditions = [eq(businesses.status, 'published')];
  if (!opts.skipCategory && input.category) conditions.push(eq(businesses.category, input.category));
  if (!opts.skipEmirate && input.emirate) conditions.push(ilike(businesses.emirate, input.emirate));
  if (!opts.skipSupplierTypes && input.supplierTypes && input.supplierTypes.length > 0) {
    conditions.push(or(...input.supplierTypes.map((t) => sql`${businesses.supplierTypes} @> ${JSON.stringify([t])}::jsonb`))!);
  }
  if (!opts.skipAmenities && input.amenities && input.amenities.length > 0) {
    conditions.push(and(...input.amenities.map((a) => sql`${businesses.amenities} @> ${JSON.stringify([a])}::jsonb`))!);
  }
  if (!opts.skipMinRating && input.minRating != null) conditions.push(ratingAtLeastCondition(dbClient, input.minRating));
  if (!opts.skipPriceRange && input.priceRange) {
    const cond = priceRangeCondition(dbClient, input.priceRange);
    if (cond) conditions.push(cond);
  }
  if (!opts.skipOpenNow && input.openNow) {
    const { dayKey, minutes } = nowInUae();
    conditions.push(openNowCondition(dayKey, minutes));
  }
  if (!opts.skipVerifiedOnly && input.verifiedOnly) {
    conditions.push(sql`${businesses.verificationLevel} != 'unverified'`);
  }
  if (input.radiusKm != null && input.lat != null && input.lng != null) {
    // Same simple squared-distance approximation this file's own
    // distance *sort* already uses (not true haversine) -- fine at this
    // app's real geography (a handful of UAE emirates, not global
    // scale) and consistent rather than introducing a second, more
    // "correct" formula only for the radius filter. ~1 degree of lat/lng
    // in the UAE is roughly 111km/101km respectively; converted to a
    // squared-degree threshold for the km radius requested.
    const kmPerDegree = 105;
    const degreeRadius = input.radiusKm / kmPerDegree;
    conditions.push(sql`((${businesses.latitude} - ${input.lat}) * (${businesses.latitude} - ${input.lat}) + (${businesses.longitude} - ${input.lng}) * (${businesses.longitude} - ${input.lng})) <= ${degreeRadius * degreeRadius}`);
  }
  if (!opts.skipSearch && input.searchQuery) {
    const term = `%${input.searchQuery}%`;
    conditions.push(
      or(
        ilike(businesses.name, term),
        ilike(businesses.description, term),
        ilike(businesses.area, term),
        exists(
          dbClient
            .select({ id: products.id })
            .from(products)
            .where(
              and(
                eq(products.businessId, businesses.id),
                eq(products.isActive, true),
                or(ilike(products.name, term), ilike(products.description, term), ilike(products.sku, term), ilike(products.category, term))
              )
            )
        )
      )!
    );
  }
  return conditions;
}

function categoryExistsCondition(dbClient: typeof db, categoryIds: string[]) {
  return exists(
    dbClient
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.businessId, businesses.id), eq(products.isActive, true), inArray(products.categoryId, categoryIds)))
  );
}

export const searchRouter = createTRPCRouter({
  advancedSearch: publicProcedure.input(advancedSearchInputSchema).query(async ({ ctx, input }) => {
    const hasCategoryFilter = !!input.categorySlugs && input.categorySlugs.length > 0;
    const categoryRows = hasCategoryFilter ? await fetchCategoryTree(ctx.db) : [];
    const descendants = buildDescendantIndex(categoryRows);
    const matchedCategoryIds = hasCategoryFilter
      ? categoryRows.filter((c) => input.categorySlugs!.includes(c.slug)).map((c) => c.id)
      : [];
    const expandedCategoryIds = matchedCategoryIds.length > 0 ? [...new Set(matchedCategoryIds.flatMap((id) => descendants(id)))] : [];

    const conditions = buildConditions(ctx.db, input);
    if (expandedCategoryIds.length > 0) conditions.push(categoryExistsCondition(ctx.db, expandedCategoryIds));
    const where = and(...conditions);

    // Business Directory Phase 12.1 task 4 -- "featured businesses
    // ranked higher (first in results for category if featured on
    // category page)." Scoped to `expandedCategoryIds` (the matched
    // category plus its full descendant subtree, same set the category
    // filter itself matches against) so a feature set on a Level 1
    // category still surfaces its business first when browsing that
    // category's own page, not only on an exact-slug match. Only
    // queried when a category filter is actually present -- an
    // unfiltered search has no "this category's featured business" to
    // rank.
    const now = new Date();
    const featuredBusinessIds =
      expandedCategoryIds.length > 0
        ? (
            await ctx.db
              .selectDistinct({ businessId: featuredBusinesses.businessId })
              .from(featuredBusinesses)
              .where(
                and(
                  eq(featuredBusinesses.featuredType, 'category_page'),
                  inArray(featuredBusinesses.categoryId, expandedCategoryIds),
                  eq(featuredBusinesses.isActive, true),
                  lte(featuredBusinesses.startDate, now),
                  gte(featuredBusinesses.endDate, now)
                )
              )
          ).map((r) => r.businessId)
        : [];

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

    const priceAgg = ctx.db
      .select({ businessId: products.businessId, minPrice: sql<string | null>`min(${products.unitPrice})`.as('min_price') })
      .from(products)
      .where(eq(products.isActive, true))
      .groupBy(products.businessId)
      .as('price_agg');

    const distanceSql =
      input.sortBy === 'distance' && input.lat != null && input.lng != null
        ? sql`((${businesses.latitude} - ${input.lat}) * (${businesses.latitude} - ${input.lat}) + (${businesses.longitude} - ${input.lng}) * (${businesses.longitude} - ${input.lng}))`
        : null;

    // Task 4's own ranking-boost applies only to the default relevance
    // ordering -- a visitor who explicitly asked for "Newest" or
    // "Highest rated" is asking for exactly that, and silently
    // reordering those on top of their own explicit choice would be a
    // worse experience than honoring it.
    const featuredFirstSql = featuredBusinessIds.length > 0 ? sql`(case when ${inArray(businesses.id, featuredBusinessIds)} then 0 else 1 end)` : null;

    const orderBy =
      input.sortBy === 'newest'
        ? [desc(businesses.createdAt)]
        : input.sortBy === 'rating'
          ? [desc(sql`coalesce(${reviewAgg.avgRating}, 0)`), desc(businesses.isFeatured)]
          : input.sortBy === 'mostReviewed'
            ? [desc(sql`coalesce(${reviewAgg.total}, 0)`), desc(businesses.isFeatured)]
            : input.sortBy === 'trending'
              ? // Deferred-items follow-up -- `trendingScore` is now a
                // real trailing-24h "views gained" delta (see
                // src/lib/trending-score.ts), recomputed hourly. `views`
                // stays as the tiebreak for businesses tied at 0 (every
                // row, until the cron's first run finishes) so this sort
                // doesn't silently collapse to `isFeatured`/insertion
                // order in the meantime.
                [desc(businesses.trendingScore), desc(businesses.views), desc(businesses.isFeatured)]
              : distanceSql
            ? [sql`(case when ${businesses.latitude} is null then 1 else 0 end)`, asc(distanceSql)]
            : [
                ...(featuredFirstSql ? [asc(featuredFirstSql)] : []),
                desc(businesses.isFeatured),
                desc(VERIFICATION_LEVEL_WEIGHT_SQL),
                asc(businesses.name),
              ];

    const [rows, totalRows] = await Promise.all([
      ctx.db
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
          // Advanced Business Directory Listing Page additions -- rich
          // card badges (hours status, amenities chips), the map view
          // (lat/lng), and the "New" badge (createdAt).
          amenities: businesses.amenities,
          structuredHours: businesses.structuredHours,
          businessHours: businesses.businessHours,
          views: businesses.views,
          trendingScore: businesses.trendingScore,
          latitude: businesses.latitude,
          longitude: businesses.longitude,
          createdAt: businesses.createdAt,
          description: businesses.description,
          minPrice: priceAgg.minPrice,
        })
        .from(businesses)
        .leftJoin(productAgg, eq(productAgg.businessId, businesses.id))
        .leftJoin(reviewAgg, eq(reviewAgg.businessId, businesses.id))
        .leftJoin(priceAgg, eq(priceAgg.businessId, businesses.id))
        .where(where)
        .orderBy(...orderBy)
        .limit(PAGE_SIZE)
        .offset((input.page - 1) * PAGE_SIZE),
      ctx.db.select({ total: count() }).from(businesses).where(where),
    ]);

    const total = totalRows[0]?.total ?? 0;

    // Facets -- each answers "results if I also picked this option,"
    // keeping every *other* current filter applied (see buildConditions'
    // own comment). Cheap at this app's real business-row count (a
    // couple dozen rows, per prior phases' own verification notes).
    const emirateFacetRows = await ctx.db
      .select({ emirate: businesses.emirate, total: count() })
      .from(businesses)
      .where(
        and(
          ...buildConditions(ctx.db, input, { skipEmirate: true }),
          ...(expandedCategoryIds.length > 0 ? [categoryExistsCondition(ctx.db, expandedCategoryIds)] : [])
        )
      )
      .groupBy(businesses.emirate);
    const emirateCountByLower = new Map(emirateFacetRows.map((r) => [r.emirate?.toLowerCase() ?? '', Number(r.total)]));
    const emirateFacets = UAE_EMIRATE_VALUES.map((e) => ({ value: e, count: emirateCountByLower.get(e.toLowerCase()) ?? 0 }));

    const supplierTypeFacets = await Promise.all(
      SUPPLIER_TYPE_VALUES.map(async (t) => {
        const [row] = await ctx.db
          .select({ total: count() })
          .from(businesses)
          .where(
            and(
              ...buildConditions(ctx.db, input, { skipSupplierTypes: true }),
              ...(expandedCategoryIds.length > 0 ? [categoryExistsCondition(ctx.db, expandedCategoryIds)] : []),
              sql`${businesses.supplierTypes} @> ${JSON.stringify([t])}::jsonb`
            )
          );
        return { value: t, count: row?.total ?? 0 };
      })
    );

    const amenityFacets = await Promise.all(
      AMENITY_VALUES.map(async (a) => {
        const [row] = await ctx.db
          .select({ total: count() })
          .from(businesses)
          .where(and(...buildConditions(ctx.db, input, { skipAmenities: true }), sql`${businesses.amenities} @> ${JSON.stringify([a])}::jsonb`));
        return { value: a, count: row?.total ?? 0 };
      })
    );

    const ratingFacets = await Promise.all(
      RATING_THRESHOLDS.map(async (threshold) => {
        const [row] = await ctx.db
          .select({ total: count() })
          .from(businesses)
          .where(and(...buildConditions(ctx.db, input, { skipMinRating: true }), ratingAtLeastCondition(ctx.db, threshold)));
        return { value: threshold, count: row?.total ?? 0 };
      })
    );

    const priceRangeFacets = await Promise.all(
      PRICE_RANGE_VALUES.map(async (range) => {
        const cond = priceRangeCondition(ctx.db, range);
        const [row] = await ctx.db
          .select({ total: count() })
          .from(businesses)
          .where(and(...buildConditions(ctx.db, input, { skipPriceRange: true }), ...(cond ? [cond] : [])));
        return { value: range, count: row?.total ?? 0 };
      })
    );

    const [openNowCount, verifiedOnlyCount] = await Promise.all([
      (async () => {
        const { dayKey, minutes } = nowInUae();
        const [row] = await ctx.db
          .select({ total: count() })
          .from(businesses)
          .where(and(...buildConditions(ctx.db, input, { skipOpenNow: true }), openNowCondition(dayKey, minutes)));
        return row?.total ?? 0;
      })(),
      (async () => {
        const [row] = await ctx.db
          .select({ total: count() })
          .from(businesses)
          .where(and(...buildConditions(ctx.db, input, { skipVerifiedOnly: true }), sql`${businesses.verificationLevel} != 'unverified'`));
        return row?.total ?? 0;
      })(),
    ]);

    const allCategoryRows = categoryRows.length > 0 ? categoryRows : await fetchCategoryTree(ctx.db);
    const allDescendants = categoryRows.length > 0 ? descendants : buildDescendantIndex(allCategoryRows);
    const level1Categories = allCategoryRows.filter((c) => c.level === 1);
    const categoryFacets = await Promise.all(
      level1Categories.map(async (c) => {
        const ids = allDescendants(c.id);
        const [row] = await ctx.db
          .select({ total: count() })
          .from(businesses)
          .where(and(...buildConditions(ctx.db, input), categoryExistsCondition(ctx.db, ids)));
        return { id: c.id, name: c.name, slug: c.slug, count: row?.total ?? 0 };
      })
    );

    // Task 3's "based on popular searches" signal -- only log a
    // real, non-empty search that actually used one of the two facets
    // the suggestion UI cares about (see getSuggestions below).
    if (total > 0 && (matchedCategoryIds.length > 0 || input.emirate)) {
      await ctx.db.insert(searchQueryLog).values({
        categoryId: matchedCategoryIds[0] ?? null,
        emirate: input.emirate ?? null,
        searchQuery: input.searchQuery ?? null,
        resultCount: total,
      });
    }

    // Algolia Search Engine (BLOCKERS.md #248) — a genuinely separate
    // log from `searchQueryLog` above (see search_analytics_log's own
    // schema comment for the full "why a second table" reasoning):
    // logs every real free-text search here, including zero-result
    // ones, which `searchQueryLog` deliberately never does.
    if (input.searchQuery) {
      void logSearchAnalytics(ctx.db, 'business', input.searchQuery, total);
    }

    const NEW_BADGE_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
    const nowMs = Date.now();

    // Task's own card-level "Save to favorites" heart -- only queried
    // for a signed-in visitor, and only against this page's own result
    // ids (not every favorite the visitor has), same "one extra cheap
    // query per page, not per card" posture as reviewAgg/productAgg
    // above.
    const favoritedIds = ctx.userId
      ? new Set(
          (
            await ctx.db
              .select({ businessId: businessFavorites.businessId })
              .from(businessFavorites)
              .where(and(eq(businessFavorites.userId, ctx.userId), inArray(businessFavorites.businessId, rows.map((r) => r.id))))
          ).map((f) => f.businessId)
        )
      : null;

    return {
      items: rows.map((r) => ({
        ...r,
        productCount: Number(r.productCount),
        avgRating: r.avgRating != null ? Number(r.avgRating) : null,
        reviewCount: Number(r.reviewCount),
        isNew: nowMs - r.createdAt.getTime() < NEW_BADGE_WINDOW_MS,
        // Deferred-items follow-up -- real trailing-24h signal now that
        // `trendingScore` exists (see the 'trending' sort above); the
        // threshold itself (5+ views gained in the window) is still a
        // chosen number, not a brief-specified one.
        isTrending: r.trendingScore >= 5,
        hoursStatus: computeHoursStatus(r.structuredHours),
        isFavorited: favoritedIds?.has(r.id) ?? false,
        priceRangeLabel: bucketForPrice(r.minPrice != null ? Number(r.minPrice) : null),
      })),
      page: input.page,
      pageSize: PAGE_SIZE,
      total,
      totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      facets: {
        emirates: emirateFacets,
        supplierTypes: supplierTypeFacets,
        categories: categoryFacets,
        amenities: amenityFacets,
        ratings: ratingFacets,
        priceRanges: priceRangeFacets,
        openNowCount,
        verifiedOnlyCount,
      },
    };
  }),

  // Advanced Business Directory Listing Page -- task's own "Real-time
  // map integration... clustering for dense areas." Same shape as
  // classifieds-map.tsx's own `getMapListings` (lightweight fields only,
  // a flat cap instead of pagination -- a map renders every matching pin
  // at once, not one page at a time), reusing this file's own
  // `buildConditions`/`categoryExistsCondition` rather than a second
  // copy of the filter logic. Unlike classifieds' own listings (no real
  // coordinates -- see that file's `getListingCoordinates` fallback),
  // `businesses.latitude`/`longitude` are real nullable columns, so rows
  // with neither set are filtered out here rather than faked onto a
  // per-area centroid -- a business with no address on file has no pin
  // to show, full stop.
  getMapListings: publicProcedure.input(advancedSearchInputSchema.omit({ page: true, sortBy: true })).query(async ({ ctx, input }) => {
    const hasCategoryFilter = !!input.categorySlugs && input.categorySlugs.length > 0;
    const categoryRows = hasCategoryFilter ? await fetchCategoryTree(ctx.db) : [];
    const descendants = buildDescendantIndex(categoryRows);
    const matchedCategoryIds = hasCategoryFilter ? categoryRows.filter((c) => input.categorySlugs!.includes(c.slug)).map((c) => c.id) : [];
    const expandedCategoryIds = matchedCategoryIds.length > 0 ? [...new Set(matchedCategoryIds.flatMap((id) => descendants(id)))] : [];

    const conditions = buildConditions(ctx.db, { ...input, page: 1, sortBy: 'relevance' });
    conditions.push(isNotNull(businesses.latitude), isNotNull(businesses.longitude));
    if (expandedCategoryIds.length > 0) conditions.push(categoryExistsCondition(ctx.db, expandedCategoryIds));

    const reviewAgg = ctx.db
      .select({ businessId: businessReviews.businessId, avgRating: sql<number | null>`avg(${businessReviews.rating})`.as('avg_rating') })
      .from(businessReviews)
      .where(eq(businessReviews.moderationStatus, 'approved'))
      .groupBy(businessReviews.businessId)
      .as('review_agg');

    const rows = await ctx.db
      .select({
        id: businesses.id,
        name: businesses.name,
        logoUrl: businesses.logoUrl,
        category: businesses.category,
        area: businesses.area,
        emirate: businesses.emirate,
        isFeatured: businesses.isFeatured,
        verificationLevel: businesses.verificationLevel,
        latitude: businesses.latitude,
        longitude: businesses.longitude,
        avgRating: reviewAgg.avgRating,
      })
      .from(businesses)
      .leftJoin(reviewAgg, eq(reviewAgg.businessId, businesses.id))
      .where(and(...conditions))
      .limit(MAP_LISTINGS_LIMIT);

    return rows.map((r) => ({ ...r, avgRating: r.avgRating != null ? Number(r.avgRating) : null }));
  }),

  // Advanced Business Directory Listing Page -- task's own "AI-Powered
  // Smart Filtering... AI understands intent, location, category, time."
  // Parses free text into the same filter shape `advancedSearch` above
  // already accepts (amenities/openNow/minRating/category), so the
  // client's flow is: call this once when the AI search bar is
  // submitted, then feed the result straight into `advancedSearch`'s own
  // input -- no separate AI-only results path to keep in sync. The
  // parser's `category` is already one of BUSINESS_CATEGORY_VALUES (see
  // business-search-parser.ts's own schema), the same enum
  // `advancedSearch`'s `category` input filters `businesses.category`
  // by directly -- deliberately NOT resolved against `categorySlugs`
  // (the separate, DB-driven product-taxonomy filter this file's own
  // header comment already distinguishes from `businesses.category`; an
  // AI prompt can't enumerate that tree reliably). Returns `null`
  // wholesale (never a partial guess) whenever the AI call itself
  // degrades -- same contract as every other AI feature in this app;
  // the client's own fallback is to run `searchQuery` as a plain
  // keyword search unchanged.
  parseNaturalLanguageQuery: publicProcedure
    .input(z.object({ query: z.string().trim().min(1).max(300) }))
    .mutation(async ({ ctx, input }) => {
      await enforceAiRateLimit('search-parse', ctx.clientIp ?? 'unknown');
      const parsed = await parseBusinessSearchQuery(input.query);
      if (!parsed) return null;

      return {
        searchQuery: parsed.keywords || null,
        category: parsed.category,
        openNow: parsed.openNow,
        amenities: parsed.amenities,
        minRating: parsed.minRating,
      };
    }),

  // Task 3 -- "'Building Materials in Dubai' auto-suggests category +
  // emirate combo based on popular searches." With a `query`, matches
  // category names and pairs each with its own real top emirate (by
  // live product/business density) rather than a generic popularity
  // list -- an autocomplete-style suggestion should reflect what the
  // visitor is actually typing. Without one, ranks real logged
  // (category, emirate) combos from `search_query_log` by frequency,
  // topping up with density-based defaults when the log is too sparse
  // (a fresh install, or few searches so far) to fill 6 suggestions --
  // see search-query-log.ts's own header comment on why no other
  // "popular searches" signal exists in this schema.
  getSuggestions: publicProcedure.input(z.object({ query: z.string().trim().max(100).optional() })).query(async ({ ctx, input }) => {
    const categoryRows = await fetchCategoryTree(ctx.db);
    const descendants = buildDescendantIndex(categoryRows);

    async function topEmirateFor(categoryId: string): Promise<{ emirate: string | null; count: number }> {
      const ids = descendants(categoryId);
      const [row] = await ctx.db
        .select({ emirate: businesses.emirate, total: count() })
        .from(businesses)
        .innerJoin(products, eq(products.businessId, businesses.id))
        .where(and(eq(businesses.status, 'published'), eq(products.isActive, true), inArray(products.categoryId, ids)))
        .groupBy(businesses.emirate)
        .orderBy(desc(count()))
        .limit(1);
      return { emirate: row?.emirate ?? null, count: row ? Number(row.total) : 0 };
    }

    if (input.query && input.query.length >= 2) {
      const term = input.query.toLowerCase();
      const matches = categoryRows.filter((c) => c.name.toLowerCase().includes(term)).slice(0, 8);
      const results = await Promise.all(
        matches.map(async (c) => {
          const top = await topEmirateFor(c.id);
          const emirate = top.emirate ?? UAE_EMIRATE_VALUES[0];
          return { categoryId: c.id, categoryName: c.name, categorySlug: c.slug, emirate, count: top.count, label: `${c.name} in ${emirate}` };
        })
      );
      return results.sort((a, b) => b.count - a.count).slice(0, 6);
    }

    const logRows = await ctx.db
      .select({ categoryId: searchQueryLog.categoryId, emirate: searchQueryLog.emirate, total: count() })
      .from(searchQueryLog)
      .where(and(isNotNull(searchQueryLog.categoryId), isNotNull(searchQueryLog.emirate)))
      .groupBy(searchQueryLog.categoryId, searchQueryLog.emirate)
      .orderBy(desc(count()))
      .limit(6);

    const catById = new Map(categoryRows.map((c) => [c.id, c]));
    const fromLog = logRows
      .filter((r) => r.categoryId && r.emirate && catById.has(r.categoryId))
      .map((r) => {
        const c = catById.get(r.categoryId!)!;
        return { categoryId: c.id, categoryName: c.name, categorySlug: c.slug, emirate: r.emirate!, count: Number(r.total), label: `${c.name} in ${r.emirate}` };
      });

    if (fromLog.length >= 3) return fromLog;

    const seen = new Set(fromLog.map((r) => `${r.categoryId}:${r.emirate}`));
    const densityResults: typeof fromLog = [];
    for (const c of categoryRows.filter((c) => c.level === 1)) {
      if (fromLog.length + densityResults.length >= 6) break;
      const top = await topEmirateFor(c.id);
      if (!top.emirate || top.count === 0) continue;
      const key = `${c.id}:${top.emirate}`;
      if (seen.has(key)) continue;
      seen.add(key);
      densityResults.push({ categoryId: c.id, categoryName: c.name, categorySlug: c.slug, emirate: top.emirate, count: top.count, label: `${c.name} in ${top.emirate}` });
    }
    return [...fromLog, ...densityResults].slice(0, 6);
  }),

  // Algolia Search Engine (BLOCKERS.md #248) — the real, always-working
  // cross-entity (business/job/member) autocomplete backing
  // src/components/search/global-search-autocomplete.tsx. Distinct
  // from `getSuggestions` above (that one only ever suggests
  // category/emirate combos for the business-directory search bar,
  // sourced from `searchQueryLog`'s own popularity data) — this is a
  // genuine live typeahead across all 3 searchable entity types this
  // app has, reusing the exact same ilike patterns
  // search.advancedSearch/jobs.list/members.list already use rather
  // than a new query shape. Small per-type limit (5, matching the
  // brief's own number) keeps this cheap enough to call on every
  // keystroke. Deliberately NOT logged to `search_analytics_log` —
  // logging every keystroke of a live-typing autocomplete would flood
  // that table with typeahead noise (e.g. "d", "du", "dub", "duba",
  // "dubai" as 5 separate "searches") that isn't real search intent;
  // the deliberate, submitted searches through advancedSearch/
  // jobs.list/members.list above are what that table's "popular
  // searches" / "no-results searches" analytics actually needs to
  // stay meaningful. When real Algolia credentials exist,
  // global-search-autocomplete.tsx prefers `getAlgoliaResults` instead
  // of this procedure — but this is the real, tested, working default,
  // with zero external dependency, regardless of Algolia's
  // configuration state.
  suggest: publicProcedure.input(z.object({ query: z.string().trim().min(1).max(100) })).query(async ({ ctx, input }) => {
    const SUGGEST_LIMIT = 5;
    const term = `%${input.query}%`;
    const notExpiredJob = or(isNull(jobs.expiresAt), gte(jobs.expiresAt, new Date()));

    const [businessRows, jobRows, memberRows] = await Promise.all([
      ctx.db
        .select({ id: businesses.id, name: businesses.name, logoUrl: businesses.logoUrl, category: businesses.category, emirate: businesses.emirate })
        .from(businesses)
        // `businesses.category` is a real Postgres enum
        // (`business_category`), not text — `ilike` against it fails
        // with a real `operator does not exist: business_category ~~*
        // unknown` error (caught by this phase's own verification
        // script), so matching stays on `name` only, same as
        // `members.list`'s own free-text search never matching against
        // its own enum columns either.
        .where(and(eq(businesses.status, 'published'), ilike(businesses.name, term)))
        .orderBy(desc(businesses.isFeatured), asc(businesses.name))
        .limit(SUGGEST_LIMIT),
      ctx.db
        .select({ id: jobs.id, title: jobs.title, company: jobs.company, area: jobs.area })
        .from(jobs)
        .where(and(eq(jobs.status, 'published'), notExpiredJob!, or(ilike(jobs.title, term), ilike(jobs.company, term))!))
        .orderBy(desc(jobs.createdAt))
        .limit(SUGGEST_LIMIT),
      ctx.db
        .select({ id: members.id, name: members.name, occupation: members.occupation, photo: members.photo })
        .from(members)
        .where(
          and(
            eq(members.showOnDirectory, true),
            eq(members.isPubliclyVisible, true),
            eq(members.profileVisibility, 'public'),
            or(ilike(members.name, term), ilike(members.occupation, term))!
          )
        )
        .orderBy(desc(members.isFeatured), asc(members.name))
        .limit(SUGGEST_LIMIT),
    ]);

    return {
      businesses: businessRows,
      jobs: jobRows,
      members: memberRows,
    };
  }),

  // Task 4 -- "users can save frequent searches ... reuse via saved
  // search list." Reuses Classifieds Phase 8's generic `saved_searches`
  // table (its `queryFilters` jsonb is already domain-agnostic), scoped
  // via `scope` so this list and Classifieds' own stay independent --
  // see that column's own schema comment. No alert wiring here (unlike
  // Classifieds' own `toggleAlert`) -- this task never asked for one,
  // and `search_alerts` filter-shape parsing is Classifieds-specific;
  // out of scope for this phase.
  saveSearch: protectedProcedure
    .input(z.object({ title: z.string().trim().min(1).max(200), filters: advancedSearchFiltersSchema }))
    .mutation(async ({ ctx, input }) => {
      const [{ total }] = await ctx.db
        .select({ total: count() })
        .from(savedSearches)
        .where(and(eq(savedSearches.userId, ctx.userId), eq(savedSearches.scope, SCOPE)));
      if (total >= MAX_SAVED_SEARCHES_PER_USER) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: `You can save up to ${MAX_SAVED_SEARCHES_PER_USER} searches.` });
      }

      const [created] = await ctx.db
        .insert(savedSearches)
        .values({ userId: ctx.userId, title: input.title, queryFilters: input.filters, scope: SCOPE })
        .returning();
      return created;
    }),

  getSavedSearches: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db
      .select({ id: savedSearches.id, title: savedSearches.title, queryFilters: savedSearches.queryFilters, createdAt: savedSearches.createdAt })
      .from(savedSearches)
      .where(and(eq(savedSearches.userId, ctx.userId), eq(savedSearches.scope, SCOPE)))
      .orderBy(desc(savedSearches.createdAt));
  }),

  deleteSavedSearch: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(savedSearches)
        .where(and(eq(savedSearches.id, input.id), eq(savedSearches.userId, ctx.userId), eq(savedSearches.scope, SCOPE)))
        .returning({ id: savedSearches.id });
      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Saved search not found' });
      return { id: deleted.id };
    }),

  // Deferred-items follow-up -- "cross-device search history sync."
  // Called by the client once a fresh (page 1) search actually returns,
  // never per-keystroke -- same "log a real search, not every debounce
  // tick" posture as this file's own searchQueryLog insert above. Skips
  // logging a search that's an exact repeat of the caller's own most
  // recent entry (typing then immediately re-submitting the same
  // filters, e.g. via browser back/forward) so the list doesn't fill up
  // with duplicates of one real search.
  logSearch: protectedProcedure
    .input(z.object({ searchQuery: z.string().trim().max(100).optional(), filters: advancedSearchFiltersSchema, resultCount: z.number().int().min(0).optional() }))
    .mutation(async ({ ctx, input }) => {
      const [mostRecent] = await ctx.db
        .select({ searchQuery: searchHistory.searchQuery, filters: searchHistory.filters })
        .from(searchHistory)
        .where(eq(searchHistory.userId, ctx.userId))
        .orderBy(desc(searchHistory.searchedAt))
        .limit(1);

      const isDuplicate = mostRecent && (mostRecent.searchQuery ?? null) === (input.searchQuery ?? null) && JSON.stringify(mostRecent.filters ?? {}) === JSON.stringify(input.filters);
      if (isDuplicate) return { logged: false };

      await ctx.db.insert(searchHistory).values({
        userId: ctx.userId,
        searchQuery: input.searchQuery ?? null,
        filters: input.filters,
        resultCount: input.resultCount ?? null,
      });

      // Trim to the cap -- delete every row past the newest
      // MAX_SEARCH_HISTORY_PER_USER, same "auto-prune on write" posture
      // as trending-score.ts's own snapshot pruning.
      const stale = await ctx.db
        .select({ id: searchHistory.id })
        .from(searchHistory)
        .where(eq(searchHistory.userId, ctx.userId))
        .orderBy(desc(searchHistory.searchedAt))
        .offset(MAX_SEARCH_HISTORY_PER_USER);
      if (stale.length > 0) {
        await ctx.db.delete(searchHistory).where(inArray(searchHistory.id, stale.map((s) => s.id)));
      }

      return { logged: true };
    }),

  getSearchHistory: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db
      .select({ id: searchHistory.id, searchQuery: searchHistory.searchQuery, filters: searchHistory.filters, searchedAt: searchHistory.searchedAt })
      .from(searchHistory)
      .where(eq(searchHistory.userId, ctx.userId))
      .orderBy(desc(searchHistory.searchedAt))
      .limit(MAX_SEARCH_HISTORY_PER_USER);
  }),

  clearSearchHistory: protectedProcedure.mutation(async ({ ctx }) => {
    await ctx.db.delete(searchHistory).where(eq(searchHistory.userId, ctx.userId));
    return { cleared: true };
  }),
});
