import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, asc, count, desc, eq, exists, gte, ilike, inArray, isNotNull, lte, or, sql } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, protectedProcedure } from '@/server/trpc/trpc';
import { db } from '@/server/db';
import { businesses, products, productCategories, businessReviews, savedSearches, searchQueryLog, featuredBusinesses } from '@/server/db/schema';
import { UAE_EMIRATE_VALUES, SUPPLIER_TYPE_VALUES } from '@/server/db/schema/enums';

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

const SORT_VALUES = ['relevance', 'rating', 'newest', 'distance'] as const;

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
});
type AdvancedSearchInput = z.infer<typeof advancedSearchInputSchema>;

const advancedSearchFiltersSchema = z.object({
  searchQuery: z.string().trim().max(100).optional(),
  categorySlugs: z.array(z.string()).optional(),
  emirate: z.enum(UAE_EMIRATE_VALUES).optional(),
  supplierTypes: z.array(z.enum(SUPPLIER_TYPE_VALUES)).optional(),
  sortBy: z.enum(SORT_VALUES).optional(),
});

const MAX_SAVED_SEARCHES_PER_USER = 20;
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
function buildConditions(
  dbClient: typeof db,
  input: AdvancedSearchInput,
  opts: { skipEmirate?: boolean; skipSupplierTypes?: boolean; skipSearch?: boolean } = {}
) {
  const conditions = [eq(businesses.status, 'published')];
  if (!opts.skipEmirate && input.emirate) conditions.push(ilike(businesses.emirate, input.emirate));
  if (!opts.skipSupplierTypes && input.supplierTypes && input.supplierTypes.length > 0) {
    conditions.push(or(...input.supplierTypes.map((t) => sql`${businesses.supplierTypes} @> ${JSON.stringify([t])}::jsonb`))!);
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
        })
        .from(businesses)
        .leftJoin(productAgg, eq(productAgg.businessId, businesses.id))
        .leftJoin(reviewAgg, eq(reviewAgg.businessId, businesses.id))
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

    return {
      items: rows.map((r) => ({
        ...r,
        productCount: Number(r.productCount),
        avgRating: r.avgRating != null ? Number(r.avgRating) : null,
        reviewCount: Number(r.reviewCount),
      })),
      page: input.page,
      pageSize: PAGE_SIZE,
      total,
      totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      facets: { emirates: emirateFacets, supplierTypes: supplierTypeFacets, categories: categoryFacets },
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
});
