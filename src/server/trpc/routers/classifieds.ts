import { stripTags } from '@/lib/strip-tags';
import { isRefusedRoom, ROOM_REFUSED } from '@/lib/room-rules';
import { assertMyUpload } from '@/lib/upload-owner';
import { randomUUID, createHash } from 'node:crypto';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, avg, count, desc, eq, gte, ilike, inArray, lte, ne, or, sql } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, protectedProcedure, adminProcedure, cachedProcedure } from '@/server/trpc/trpc';
import type { db as dbInstance } from '@/server/db';
import {
  classifieds,
  classifiedRatings,
  favorites,
  members,
  savedSearches,
  searchAlerts,
  sellerPerformance,
  priceHistory,
  conversations,
  transactions,
  user,
  fraudFlags,
} from '@/server/db/schema';
import {
  ALERT_FREQUENCY_VALUES,
  CLASSIFIED_CATEGORY_VALUES,
  CLASSIFIED_CONDITION_VALUES,
  classifiedStatusEnum,
  UAE_AREA_VALUES,
} from '@/server/db/schema/enums';
import { uploadBuffer, deleteStoredFile } from '@/lib/storage';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';
import { getListingCoordinates } from '@/lib/uae-area-coordinates';
import { recomputeSellerPerformance, zeroSellerPerformance } from '@/lib/seller-performance';
import { runCreateTimeFraudChecks, checkEditFrequency } from '@/lib/fraud-detection';
import { getOrSetCache, hashInput, invalidateCachePattern } from '@/lib/cache';
import { awardBadgesForUser } from '@/lib/badges/award-engine';

// Optimization Phase 3 task 4 — "on listing create/update/delete, flush
// relevant cache keys." Cache keys are opaque hashes of a filter
// combination, not decomposable back into "which area/category this
// listing affects" without a reverse index — a full-namespace flush on
// every write is simpler and, at this app's real traffic/listing
// volume, cheap (see src/lib/cache.ts's own comment). Called from every
// mutation that changes what a listing/search/trending result would
// show: create, update, delete, markSold, adminUpdate, adminDelete —
// not from rating/message/transaction mutations, which don't change
// anything `list`/`getTrendingListings` themselves select.
async function invalidateListingCaches(): Promise<void> {
  await Promise.all([invalidateCachePattern('classifieds:search:*'), invalidateCachePattern('classifieds:trending:*')]);
}

const PAGE_SIZE = 12;
const ADMIN_PAGE_SIZE = 30;
const FAVORITES_PAGE_SIZE = 12;
const RELATED_LIMIT = 5;

// Optimization Phase 3 — task 3's own literal TTLs. Search is short
// (users expect a just-posted listing to show up soon); trending is
// longer (task's own "daily snapshots fine" — a view-count ranking
// doesn't need to react within minutes).
const SEARCH_CACHE_TTL_SECONDS = 5 * 60;
const TRENDING_CACHE_TTL_SECONDS = 30 * 60;
// "Top 5 most-viewed" is the homepage section's actual size — kept as
// this endpoint's page size too (not PAGE_SIZE) so page 1 alone is
// exactly the trending section, with pagination available if a future
// consumer wants to page further into the ranking. See BLOCKERS.md.
const TRENDING_PAGE_SIZE = 5;

// No signed-in caller ever has an empty-string user id (Better Auth
// generates real random ids) — used as a sentinel so the isFavorited
// left join below can run unconditionally instead of needing two
// separate query-building paths for signed-in vs signed-out callers.
// See BLOCKERS.md.
const NO_USER_SENTINEL = '';

// Keys/shapes match ClassifiedsBrowser's URL query params exactly
// (see saved-searches.ts) — validated on the way in (saveSearch) and
// on the way back out of storage (getNewListingsForAlert, since jsonb
// round-trips as `unknown`), so a hand-crafted or legacy-shaped
// payload can't silently produce a broken query.
const savedSearchFiltersSchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.enum(CLASSIFIED_CATEGORY_VALUES).optional(),
  area: z.enum(UAE_AREA_VALUES).optional(),
  condition: z.enum(CLASSIFIED_CONDITION_VALUES).optional(),
  priceMin: z.number().int().min(0).optional(),
  priceMax: z.number().int().min(0).optional(),
  rating: z.literal('4plus').optional(),
  verified: z.literal('1').optional(),
});

const MAX_SAVED_SEARCHES_PER_USER = 20;

// Shared between `list` and `getNewListingsForAlert` so a saved
// search's alert matches exactly what the browse page itself would
// have shown for those filters — one set of filter-to-SQL rules, not
// two that could drift apart.
function buildActiveListingConditions(
  db: typeof dbInstance,
  input: {
    search?: string;
    category?: (typeof CLASSIFIED_CATEGORY_VALUES)[number];
    uaeArea?: (typeof UAE_AREA_VALUES)[number];
    condition?: (typeof CLASSIFIED_CONDITION_VALUES)[number];
    priceMin?: number;
    priceMax?: number;
    minRating4Plus?: boolean;
    verifiedOnly?: boolean;
  }
) {
  // Classifieds Phase 9.3 — task 4's visibility gate: a listing whose
  // fraud risk exceeds 70 is hidden from every search/list surface,
  // not deleted (an admin can still find and approve it via adminList,
  // which reads every listing regardless of status/needsReview).
  const conditions = [eq(classifieds.status, 'active'), notExpired, eq(classifieds.needsReview, false)];
  if (input.category) conditions.push(eq(classifieds.category, input.category));
  if (input.uaeArea) conditions.push(eq(classifieds.uaeArea, input.uaeArea));
  if (input.condition) conditions.push(eq(classifieds.condition, input.condition));
  if (input.priceMin != null) conditions.push(gte(classifieds.price, input.priceMin));
  if (input.priceMax != null) conditions.push(lte(classifieds.price, input.priceMax));
  if (input.verifiedOnly) conditions.push(eq(members.isVerified, true));
  if (input.search) {
    const term = `%${input.search}%`;
    conditions.push(or(ilike(classifieds.title, term), ilike(classifieds.description, term))!);
  }
  const ratingAgg = db
    .select({ listingId: classifiedRatings.listingId, avgRating: avg(classifiedRatings.rating).as('avg_rating') })
    .from(classifiedRatings)
    .groupBy(classifiedRatings.listingId)
    .as('rating_agg');
  if (input.minRating4Plus) conditions.push(sql`${ratingAgg.avgRating} >= 4`);
  return { conditions, ratingAgg };
}

function filtersFromSavedSearch(stored: unknown) {
  const parsed = savedSearchFiltersSchema.parse(stored);
  return {
    search: parsed.q,
    category: parsed.category,
    uaeArea: parsed.area,
    condition: parsed.condition,
    priceMin: parsed.priceMin,
    priceMax: parsed.priceMax,
    minRating4Plus: parsed.rating === '4plus',
    verifiedOnly: parsed.verified === '1',
  };
}

// Nginx's client_max_body_size is 16M (see SECURITY_AUDIT.md-adjacent
// infra notes) — 4 photos x 2MB stays well under that after base64's
// ~1.37x expansion (~11MB), with headroom for the rest of the form
// fields. See BLOCKERS.md.
const MAX_PHOTOS = 4;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

// A classified auto-expires 30 days after posting — see BLOCKERS.md for
// why 30 (not user-configurable, unlike jobs.expiresAt).
const LISTING_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

// Classifieds Phase 6 — bulk upload. Row shape is the brief's literal CSV
// column list (title, category, price, description, area, condition);
// `bulkCreate` itself validates each row against this individually rather
// than taking `bulkRowSchema.array()` as the mutation input — see the
// comment on `bulkCreate` for why. "10 per request" is enforced as the
// outer array's max length; "50/day" via `checkRateLimit`'s new `amount`
// param, keyed separately from `create`'s own 5/24h limit since bulk
// upload is deliberately a higher-volume tool for prolific sellers, not
// meant to share the single-post budget. See BLOCKERS.md.
const bulkRowSchema = z.object({
  title: z.string().max(1200).transform(stripTags).pipe(z.string().trim().min(2).max(200)),
  // A room needs the owner's confirmation, so it is posted one at a time.
  category: z.enum(CLASSIFIED_CATEGORY_VALUES).exclude(['rooms']).default('other'),
  price: z.number().int().min(0).optional(),
  description: z.string().max(5000).transform(stripTags).pipe(z.string().trim().min(10).max(4000)),
  area: z.enum(UAE_AREA_VALUES),
  condition: z.enum(CLASSIFIED_CONDITION_VALUES).default('used'),
});
const MAX_BULK_ROWS_PER_REQUEST = 10;
const BULK_DAILY_LIMIT = 50;
const BULK_DAILY_WINDOW_SECONDS = 24 * 60 * 60;

// Rate-limited by userId, not IP (unlike the LLH form's anonymous public
// endpoint) — classifieds.create is protectedProcedure, so the caller is
// already identified; keying on userId is more precise than IP and
// avoids penalizing a shared-network household/office for one member's
// posting activity. 5 posts/24h is generous for a real person listing a
// handful of items while still meaningfully throttling a spam account.
// See BLOCKERS.md.
const CREATE_LIMIT = 5;
const CREATE_WINDOW_SECONDS = 24 * 60 * 60;

// Classifieds Phase 8.1 — map view has no pagination UI of its own (a
// cluster count badge stands in for it), so this is a flat safety cap
// rather than a real page size.
const MAP_LISTINGS_LIMIT = 500;

// Same contactInfoVisible pattern as members/businesses/jobs — reused
// deliberately, not reinvented.
function toDetail(row: typeof classifieds.$inferSelect, isAuthed: boolean) {
  if (isAuthed) return { ...row, contactInfoVisible: true as const };
  return { ...row, contactPhone: null, contactInfoVisible: false as const };
}

const notExpired = gte(classifieds.expiresAt, new Date());

export const classifiedsRouter = createTRPCRouter({
  list: cachedProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        search: z.string().trim().max(100).optional(),
        category: z.enum(CLASSIFIED_CATEGORY_VALUES).optional(),
        uaeArea: z.enum(UAE_AREA_VALUES).optional(),
        condition: z.enum(CLASSIFIED_CONDITION_VALUES).optional(),
        priceMin: z.number().int().min(0).optional(),
        priceMax: z.number().int().min(0).optional(),
        // "4+ stars only" per the brief's own wording — a single toggle,
        // not an arbitrary 1-5 threshold.
        minRating4Plus: z.boolean().optional(),
        verifiedOnly: z.boolean().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      // Optimization Phase 3 — task 1's own literal
      // "classifieds:search:{filters_hash}:{page}" key shape: the hash
      // covers every filter *except* page (so the same filter set across
      // pages shares one hash, just a different suffix, matching the
      // task's own two-part key). Deliberately does NOT include
      // ctx.userId — `isFavorited` is the one genuinely viewer-dependent
      // field this query used to return, so it's excluded from what
      // gets cached and computed live instead, right below. Caching the
      // *whole* row set keyed only by filters would have leaked one
      // user's favorite/heart state into every other user's cached
      // response — a real correctness bug, not just a staleness one.
      const { page, ...filters } = input;
      const cacheKey = `classifieds:search:${hashInput(filters)}:${page}`;

      const { rows, total } = await getOrSetCache({
        key: cacheKey,
        namespace: 'classifieds:search',
        ttlSeconds: SEARCH_CACHE_TTL_SECONDS,
        marker: ctx.cacheEvent,
        compute: async () => {
          // Derived table, not a GROUP BY on the outer query — this keeps
          // the outer SELECT a plain per-row query (still joined to
          // `members` per-row) instead of forcing every selected column
          // into a GROUP BY just to compute one aggregate. See BLOCKERS.md.
          const { conditions, ratingAgg } = buildActiveListingConditions(ctx.db, input);
          const where = and(...conditions);

          const [rows, totalRows] = await Promise.all([
            ctx.db
              .select({
                id: classifieds.id,
                title: classifieds.title,
                category: classifieds.category,
                price: classifieds.price,
                uaeArea: classifieds.uaeArea,
                condition: classifieds.condition,
                photoUrls: classifieds.photoUrls,
                photoAltTexts: classifieds.photoAltTexts,
                createdAt: classifieds.createdAt,
                posterIsVerified: members.isVerified,
                // Classifieds Phase 8.2 — mini score badge. Left-joined
                // from the stored `seller_performance` row (see
                // src/lib/seller-performance.ts) rather than computed
                // live per row, so a list page of 12 cards costs one
                // join, not 12 extra aggregate queries.
                sellerScore: sellerPerformance.score,
                sellerIsTrusted: sellerPerformance.isTrusted,
              })
              .from(classifieds)
              .leftJoin(members, eq(members.userId, classifieds.posterId))
              .leftJoin(ratingAgg, eq(ratingAgg.listingId, classifieds.id))
              .leftJoin(sellerPerformance, eq(sellerPerformance.sellerId, classifieds.posterId))
              .where(where)
              .orderBy(desc(classifieds.createdAt))
              .limit(PAGE_SIZE)
              .offset((input.page - 1) * PAGE_SIZE),
            ctx.db
              .select({ total: count() })
              .from(classifieds)
              .leftJoin(members, eq(members.userId, classifieds.posterId))
              .leftJoin(ratingAgg, eq(ratingAgg.listingId, classifieds.id))
              .where(where),
          ]);

          return { rows, total: totalRows[0]?.total ?? 0 };
        },
      });

      // Live per-viewer overlay — never cached, always fresh. Skipped
      // entirely (not even a query) for a signed-out caller or an empty
      // page, the two cases where it can only ever be `false` anyway.
      const favoritedIds =
        ctx.userId && rows.length > 0
          ? new Set(
              (
                await ctx.db
                  .select({ classifiedId: favorites.classifiedId })
                  .from(favorites)
                  .where(and(eq(favorites.userId, ctx.userId), inArray(favorites.classifiedId, rows.map((r) => r.id))))
              ).map((f) => f.classifiedId)
            )
          : new Set<string>();

      return {
        items: rows.map((row) => ({ ...row, isFavorited: favoritedIds.has(row.id) })),
        page: input.page,
        pageSize: PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      };
    }),

  // Classifieds Phase 8.1 — map view. Same filters as `list` (minus
  // pagination — the map plots everything matching at once, clustering
  // handles density) reusing `buildActiveListingConditions` so map and
  // grid views can never silently disagree on which listings count as
  // "active." Coordinates aren't stored anywhere (see
  // src/lib/uae-area-coordinates.ts) — computed here from each row's
  // `uaeArea` + `id` instead of persisted, so no migration was needed.
  getMapListings: publicProcedure
    .input(
      z.object({
        search: z.string().trim().max(100).optional(),
        category: z.enum(CLASSIFIED_CATEGORY_VALUES).optional(),
        uaeArea: z.enum(UAE_AREA_VALUES).optional(),
        condition: z.enum(CLASSIFIED_CONDITION_VALUES).optional(),
        priceMin: z.number().int().min(0).optional(),
        priceMax: z.number().int().min(0).optional(),
        minRating4Plus: z.boolean().optional(),
        verifiedOnly: z.boolean().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const { conditions, ratingAgg } = buildActiveListingConditions(ctx.db, input);
      const where = and(...conditions);

      const rows = await ctx.db
        .select({
          id: classifieds.id,
          title: classifieds.title,
          category: classifieds.category,
          price: classifieds.price,
          uaeArea: classifieds.uaeArea,
          photoUrls: classifieds.photoUrls,
          photoAltTexts: classifieds.photoAltTexts,
          posterIsVerified: members.isVerified,
        })
        .from(classifieds)
        .leftJoin(members, eq(members.userId, classifieds.posterId))
        .leftJoin(ratingAgg, eq(ratingAgg.listingId, classifieds.id))
        .where(where)
        .orderBy(desc(classifieds.createdAt))
        .limit(MAP_LISTINGS_LIMIT);

      return rows.map((row) => ({
        ...row,
        ...getListingCoordinates(row.uaeArea, row.id),
      }));
    }),

  getById: publicProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({
          classified: classifieds,
          posterIsVerified: members.isVerified,
          // SEO Phase 2.2 — same real, publicly-rendered `members.name`
          // the seller profile page (`/classifieds/seller/[id]`) already
          // shows unconditionally in its own <h1> (see getSellerProfile
          // right below in this same file) — added here, to this
          // already-existing `members` join, so `buildProductSchema`'s
          // `seller.name` never has to fabricate or separately query for
          // a display name. Real column, real join, no new privacy
          // surface: this name was already public before this change.
          posterName: members.name,
          sellerScore: sellerPerformance.score,
          sellerIsTrusted: sellerPerformance.isTrusted,
        })
        .from(classifieds)
        .leftJoin(members, eq(members.userId, classifieds.posterId))
        .leftJoin(sellerPerformance, eq(sellerPerformance.sellerId, classifieds.posterId))
        .where(eq(classifieds.id, input.id))
        .limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Listing not found' });

      // The owner and admins can still open their own sold/expired listing
      // (e.g. right after clicking "Mark as sold") — everyone else only
      // sees active, not-yet-expired listings, same as `list`.
      const isOwnerOrAdmin = ctx.userId === row.classified.posterId || ctx.session?.user?.role === 'admin';
      if (!isOwnerOrAdmin && (row.classified.status !== 'active' || row.classified.expiresAt < new Date() || row.classified.needsReview)) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Listing not found' });
      }

      // A raw per-load counter (Classifieds Phase 2's own wording: "increment
      // on each detail-page load") — not deduplicated by visitor/session, so
      // the owner refreshing their own listing counts too. Atomic
      // `SET view_count = view_count + 1`, not read-then-write, so concurrent
      // loads can't clobber each other's increment. See BLOCKERS.md.
      await ctx.db
        .update(classifieds)
        .set({ viewCount: sql`${classifieds.viewCount} + 1` })
        .where(eq(classifieds.id, input.id));

      return {
        ...toDetail(row.classified, !!ctx.session?.user),
        waitingForApproval: row.classified.needsReview && row.classified.status === 'active',
        posterIsVerified: !!row.posterIsVerified,
        posterName: row.posterName ?? null,
        sellerScore: row.sellerScore,
        sellerIsTrusted: !!row.sellerIsTrusted,
      };
    }),

  // Average + count for the star display, plus the caller's own existing
  // rating (if any) so the "Add Review" form can show "you rated this
  // X" instead of a blank form — a small addition beyond the brief's
  // literal "average + count for display", made possible for free by
  // addRating being an upsert (see addRating below). See BLOCKERS.md.
  getListingRating: publicProcedure
    .input(z.object({ listingId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [agg] = await ctx.db
        .select({ average: avg(classifiedRatings.rating), count: count() })
        .from(classifiedRatings)
        .where(eq(classifiedRatings.listingId, input.listingId));

      let myRating: { rating: number; reviewText: string | null } | null = null;
      if (ctx.userId) {
        const [mine] = await ctx.db
          .select({ rating: classifiedRatings.rating, reviewText: classifiedRatings.reviewText })
          .from(classifiedRatings)
          .where(and(eq(classifiedRatings.listingId, input.listingId), eq(classifiedRatings.reviewerId, ctx.userId)))
          .limit(1);
        myRating = mine ?? null;
      }

      return {
        average: agg?.average != null ? Number(agg.average) : null,
        count: agg?.count ?? 0,
        myRating,
      };
    }),

  // Sign-in required, one rating per (listing, reviewer) — enforced at
  // the DB level via classified_ratings' unique constraint, not just
  // this pre-check. Implemented as an upsert (a user revisiting to
  // change their star rating or review text updates their existing row
  // rather than being rejected outright) — "one rating per user per
  // listing" reads as an invariant on the data, not "you only ever get
  // one submission attempt." See BLOCKERS.md.
  addRating: protectedProcedure
    .input(
      z.object({
        listingId: z.string().uuid(),
        rating: z.number().int().min(1).max(5),
        reviewText: z.string().trim().max(2000).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [listing] = await ctx.db
        .select({ posterId: classifieds.posterId })
        .from(classifieds)
        .where(eq(classifieds.id, input.listingId))
        .limit(1);
      if (!listing) throw new TRPCError({ code: 'NOT_FOUND', message: 'Listing not found' });

      // Sellers rating their own listing would be a meaningless trust
      // signal — blocked outright rather than left to social norms.
      if (listing.posterId === ctx.userId) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: "You can't rate your own listing." });
      }

      const [result] = await ctx.db
        .insert(classifiedRatings)
        .values({
          listingId: input.listingId,
          reviewerId: ctx.userId,
          rating: input.rating,
          reviewText: input.reviewText ?? null,
        })
        .onConflictDoUpdate({
          target: [classifiedRatings.listingId, classifiedRatings.reviewerId],
          set: { rating: input.rating, reviewText: input.reviewText ?? null },
        })
        .returning();

      // Classifieds Phase 8.2 — a rating changes this seller's
      // avgRating/totalRatings/repeatBuyerCount, so their stored
      // performance row would otherwise go stale until their next sale.
      await recomputeSellerPerformance(ctx.db, listing.posterId);

      // Profile Enhancement Phase 2.6 — "Helpful" keys off reviews
      // written by the reviewer; "Top Rated" keys off the seller's own
      // just-recomputed avgRating, so both sides are checked.
      await Promise.all([awardBadgesForUser(ctx.db, ctx.userId), awardBadgesForUser(ctx.db, listing.posterId)]);

      return result;
    }),

  // Top-viewed active, not-yet-expired listings — same shape as `list`
  // (reuses ClassifiedCard on the client) plus viewCount for display.
  // Ties broken by newest first, so two listings with the same view
  // count don't jump around between requests.
  // Optimization Phase 3 — task 1's own literal key names
  // "classifieds:trending:{area}", but this procedure has never taken
  // an area filter (it's a site-wide top-viewed ranking, always has
  // been) — keyed on `page` instead of a nonexistent area param. See
  // BLOCKERS.md.
  getTrendingListings: cachedProcedure
    .input(z.object({ page: z.number().int().min(1).default(1) }))
    .query(async ({ ctx, input }) => {
      const cacheKey = `classifieds:trending:${input.page}`;

      const { rows, total } = await getOrSetCache({
        key: cacheKey,
        namespace: 'classifieds:trending',
        ttlSeconds: TRENDING_CACHE_TTL_SECONDS,
        marker: ctx.cacheEvent,
        compute: async () => {
          const where = and(eq(classifieds.status, 'active'), notExpired, eq(classifieds.needsReview, false));

          const [rows, totalRows] = await Promise.all([
            ctx.db
              .select({
                id: classifieds.id,
                title: classifieds.title,
                category: classifieds.category,
                price: classifieds.price,
                uaeArea: classifieds.uaeArea,
                condition: classifieds.condition,
                photoUrls: classifieds.photoUrls,
                photoAltTexts: classifieds.photoAltTexts,
                createdAt: classifieds.createdAt,
                viewCount: classifieds.viewCount,
                posterIsVerified: members.isVerified,
              })
              .from(classifieds)
              .leftJoin(members, eq(members.userId, classifieds.posterId))
              .where(where)
              .orderBy(desc(classifieds.viewCount), desc(classifieds.createdAt))
              .limit(TRENDING_PAGE_SIZE)
              .offset((input.page - 1) * TRENDING_PAGE_SIZE),
            ctx.db.select({ total: count() }).from(classifieds).where(where),
          ]);

          return { rows, total: totalRows[0]?.total ?? 0 };
        },
      });

      // Same live per-viewer overlay as `list` above — isFavorited is
      // never part of the cached payload.
      const favoritedIds =
        ctx.userId && rows.length > 0
          ? new Set(
              (
                await ctx.db
                  .select({ classifiedId: favorites.classifiedId })
                  .from(favorites)
                  .where(and(eq(favorites.userId, ctx.userId), inArray(favorites.classifiedId, rows.map((r) => r.id))))
              ).map((f) => f.classifiedId)
            )
          : new Set<string>();

      return {
        items: rows.map((row) => ({ ...row, isFavorited: favoritedIds.has(row.id) })),
        page: input.page,
        pageSize: TRENDING_PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / TRENDING_PAGE_SIZE)),
      };
    }),

  // Toggle, not separate add/remove mutations — the client always knows
  // the current state (it just rendered the heart), so one round trip
  // that flips it is simpler than two mutations plus client-side
  // branching on which to call. Existence-check-then-branch, not an
  // upsert, because favoriting is a pure membership toggle with no
  // fields to update on a re-favorite — unlike addRating, there's
  // nothing an upsert would ever need to overwrite.
  favorite: protectedProcedure
    .input(z.object({ classifiedId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db
        .select({ id: favorites.id })
        .from(favorites)
        .where(and(eq(favorites.classifiedId, input.classifiedId), eq(favorites.userId, ctx.userId)))
        .limit(1);

      if (existing) {
        await ctx.db.delete(favorites).where(eq(favorites.id, existing.id));
        return { favorited: false };
      }

      // Race between two rapid double-clicks could both pass the SELECT
      // above and both attempt an insert — backstopped by
      // favorites_user_classified_unique, not just this check.
      try {
        await ctx.db.insert(favorites).values({ userId: ctx.userId, classifiedId: input.classifiedId });
        return { favorited: true };
      } catch (err) {
        if (err && typeof err === 'object' && 'code' in err && err.code === '23505') {
          return { favorited: true };
        }
        throw err;
      }
    }),

  // Dashboard "My Favorites" tab — every status, same reasoning as
  // myListings (a favorited listing that later sold or expired should
  // still show up, not silently vanish from the list).
  getFavorites: protectedProcedure
    .input(z.object({ page: z.number().int().min(1).default(1) }))
    .query(async ({ ctx, input }) => {
      const where = eq(favorites.userId, ctx.userId);

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            id: classifieds.id,
            title: classifieds.title,
            category: classifieds.category,
            price: classifieds.price,
            uaeArea: classifieds.uaeArea,
            condition: classifieds.condition,
            photoUrls: classifieds.photoUrls,
            photoAltTexts: classifieds.photoAltTexts,
            status: classifieds.status,
            createdAt: classifieds.createdAt,
            posterIsVerified: members.isVerified,
            favoritedAt: favorites.createdAt,
          })
          .from(favorites)
          .innerJoin(classifieds, eq(classifieds.id, favorites.classifiedId))
          .leftJoin(members, eq(members.userId, classifieds.posterId))
          .where(where)
          .orderBy(desc(favorites.createdAt))
          .limit(FAVORITES_PAGE_SIZE)
          .offset((input.page - 1) * FAVORITES_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(favorites).where(where),
      ]);

      const total = totalRows[0]?.total ?? 0;
      return {
        items: rows.map((r) => ({ ...r, isFavorited: true as const })),
        page: input.page,
        pageSize: FAVORITES_PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / FAVORITES_PAGE_SIZE)),
      };
    }),

  // "Similar listings" sidebar — same category AND same area, active
  // and not expired, excluding the listing itself. No pagination (the
  // brief asks for "3-5", a fixed small set for a sidebar, not a
  // browsable list of its own).
  getRelated: publicProcedure
    .input(z.object({ listingId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [current] = await ctx.db
        .select({ status: classifieds.status, needsReview: classifieds.needsReview, category: classifieds.category, uaeArea: classifieds.uaeArea })
        .from(classifieds)
        .where(eq(classifieds.id, input.listingId))
        .limit(1);
      if (!current) return [];

      return ctx.db
        .select({
          id: classifieds.id,
          title: classifieds.title,
          category: classifieds.category,
          price: classifieds.price,
          uaeArea: classifieds.uaeArea,
          condition: classifieds.condition,
          photoUrls: classifieds.photoUrls,
          photoAltTexts: classifieds.photoAltTexts,
          createdAt: classifieds.createdAt,
          posterIsVerified: members.isVerified,
          isFavorited: sql<boolean>`${favorites.id} is not null`,
        })
        .from(classifieds)
        .leftJoin(members, eq(members.userId, classifieds.posterId))
        .leftJoin(favorites, and(eq(favorites.classifiedId, classifieds.id), eq(favorites.userId, ctx.userId ?? NO_USER_SENTINEL)))
        .where(
          and(
            eq(classifieds.category, current.category),
            eq(classifieds.uaeArea, current.uaeArea),
            ne(classifieds.id, input.listingId),
            eq(classifieds.status, 'active'),
            notExpired,
            eq(classifieds.needsReview, false)
          )
        )
        .orderBy(desc(classifieds.createdAt))
        .limit(RELATED_LIMIT);
    }),

  // Filters mirror the URL query params 1:1 (see savedSearchFiltersSchema)
  // — the client just hands over its current searchParams as-is. Capped
  // per user against unbounded growth from someone saving every tweak
  // of a filter as a new search; not rate-limited beyond that since
  // it's a low-frequency, already-authenticated action.
  saveSearch: protectedProcedure
    .input(z.object({ title: z.string().trim().min(1).max(200), filters: savedSearchFiltersSchema }))
    .mutation(async ({ ctx, input }) => {
      // Business Directory Phase 10.3 introduced a second domain
      // (`search.ts`'s own `business_directory` scope) sharing this
      // same table -- every read/count here is scoped to
      // `'classifieds'` (see saved-searches.ts's own `scope` column
      // comment) so a user's classifieds cap/list is never affected
      // by, or mixed with, their business-directory saved searches.
      const [{ total }] = await ctx.db
        .select({ total: count() })
        .from(savedSearches)
        .where(and(eq(savedSearches.userId, ctx.userId), eq(savedSearches.scope, 'classifieds')));
      if (total >= MAX_SAVED_SEARCHES_PER_USER) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: `You can save up to ${MAX_SAVED_SEARCHES_PER_USER} searches.` });
      }

      const [created] = await ctx.db
        .insert(savedSearches)
        .values({ userId: ctx.userId, title: input.title, queryFilters: input.filters, scope: 'classifieds' })
        .returning();
      return created;
    }),

  // Left join to search_alerts (0-or-1 per saved search, enforced by
  // search_alerts_saved_search_unique) so the sidebar can render the
  // bell's on/off + frequency state in the same query, not a second
  // round trip per saved search.
  getSavedSearches: protectedProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({
        id: savedSearches.id,
        title: savedSearches.title,
        queryFilters: savedSearches.queryFilters,
        createdAt: savedSearches.createdAt,
        alertIsActive: searchAlerts.isActive,
        alertFrequency: searchAlerts.alertFrequency,
      })
      .from(savedSearches)
      .leftJoin(searchAlerts, eq(searchAlerts.savedSearchId, savedSearches.id))
      .where(and(eq(savedSearches.userId, ctx.userId), eq(savedSearches.scope, 'classifieds')))
      .orderBy(desc(savedSearches.createdAt));

    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      queryFilters: r.queryFilters,
      createdAt: r.createdAt,
      alert: r.alertFrequency ? { isActive: !!r.alertIsActive, alertFrequency: r.alertFrequency } : null,
    }));
  }),

  deleteSavedSearch: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(savedSearches)
        .where(and(eq(savedSearches.id, input.id), eq(savedSearches.userId, ctx.userId)))
        .returning({ id: savedSearches.id });
      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Saved search not found' });
      return { id: deleted.id };
    }),

  // Dual-purpose, matching the brief's single `toggleAlert` name rather
  // than a separate on/off mutation plus a separate frequency setter:
  // no alert row yet → create one (on, given frequency or 'daily').
  // Alert exists and a frequency was given → just update the frequency
  // (setting frequency shouldn't silently flip an active alert off).
  // Alert exists and no frequency was given → flip isActive (the bell).
  toggleAlert: protectedProcedure
    .input(z.object({ savedSearchId: z.string().uuid(), alertFrequency: z.enum(ALERT_FREQUENCY_VALUES).optional() }))
    .mutation(async ({ ctx, input }) => {
      const [search] = await ctx.db
        .select({ id: savedSearches.id })
        .from(savedSearches)
        .where(and(eq(savedSearches.id, input.savedSearchId), eq(savedSearches.userId, ctx.userId)))
        .limit(1);
      if (!search) throw new TRPCError({ code: 'NOT_FOUND', message: 'Saved search not found' });

      const [existing] = await ctx.db
        .select()
        .from(searchAlerts)
        .where(eq(searchAlerts.savedSearchId, input.savedSearchId))
        .limit(1);

      if (!existing) {
        const [created] = await ctx.db
          .insert(searchAlerts)
          .values({
            userId: ctx.userId,
            savedSearchId: input.savedSearchId,
            alertFrequency: input.alertFrequency ?? 'daily',
            isActive: true,
          })
          .returning();
        return created;
      }

      const [updated] = await ctx.db
        .update(searchAlerts)
        .set(input.alertFrequency ? { alertFrequency: input.alertFrequency } : { isActive: !existing.isActive })
        .where(eq(searchAlerts.id, existing.id))
        .returning();
      return updated;
    }),

  // Listings posted since the alert's last_notified_at matching its
  // saved search's filters — the read half of the alert system. The
  // brief explicitly deferred the send/schedule half (task 4: "skip
  // job execution"), so last_notified_at is never advanced by this
  // query; it only moves when a real job (not built this pass) sends a
  // notification. Owner-only, same NOT_FOUND-not-FORBIDDEN pattern as
  // markSold/update/delete — an admin needing to run this for someone
  // else's alert (task 4's "admin can trigger manually") does so via a
  // server-side caller, not by impersonating the owner through this
  // endpoint. See BLOCKERS.md.
  getNewListingsForAlert: protectedProcedure
    .input(z.object({ savedSearchId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({ search: savedSearches, alert: searchAlerts })
        .from(savedSearches)
        .innerJoin(searchAlerts, eq(searchAlerts.savedSearchId, savedSearches.id))
        .where(and(eq(savedSearches.id, input.savedSearchId), eq(savedSearches.userId, ctx.userId)))
        .limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Saved search or alert not found' });

      const filters = filtersFromSavedSearch(row.search.queryFilters);
      const { conditions } = buildActiveListingConditions(ctx.db, filters);
      conditions.push(gte(classifieds.createdAt, row.alert.lastNotifiedAt));

      return ctx.db
        .select({
          id: classifieds.id,
          title: classifieds.title,
          category: classifieds.category,
          price: classifieds.price,
          uaeArea: classifieds.uaeArea,
          condition: classifieds.condition,
          photoUrls: classifieds.photoUrls,
          photoAltTexts: classifieds.photoAltTexts,
          createdAt: classifieds.createdAt,
        })
        .from(classifieds)
        .leftJoin(members, eq(members.userId, classifieds.posterId))
        .where(and(...conditions))
        .orderBy(desc(classifieds.createdAt))
        .limit(50);
    }),

  create: protectedProcedure
    .input(
      z.object({
        title: z.string().max(1200).transform(stripTags).pipe(z.string().trim().min(2).max(200)),
        category: z.enum(CLASSIFIED_CATEGORY_VALUES).default('other'),
        condition: z.enum(CLASSIFIED_CONDITION_VALUES).default('used'),
        price: z.number().int().min(0).optional(),
        description: z.string().max(5000).transform(stripTags).pipe(z.string().trim().min(10).max(4000)),
        uaeArea: z.enum(UAE_AREA_VALUES),
        contactPhone: z.string().trim().min(6).max(30),
        photos: z
          .array(
            z.object({
              filename: z.string().trim().min(1).max(255),
              contentType: z.enum(['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
              dataBase64: z.string().min(1),
              // SEO Phase 5.2 task 3 -- required, not optional, unlike
              // members' photoAltText (which is conditionally required
              // only when a NEW photo is sent — see members.ts). Every
              // photo in this array is, by definition, a new upload
              // happening in this same call, so there's no "unchanged
              // existing photo" case to carve out.
              altText: z.string().trim().min(1, 'Add alt text describing this photo.').max(300),
            })
          )
          .max(MAX_PHOTOS)
          .optional(),
        // Already uploaded via POST /api/classifieds/upload-video by the
        // time this mutation runs — see that route for why video takes a
        // separate upload step instead of inline base64 like photos above.
        // Just a plain string here, not re-validated against MIME/size
        // (the upload route already enforced both).
        videoUrl: z.string().trim().min(1).optional(),
        roomConfirmed: z.boolean().optional(),
        consent: z.literal(true, { message: 'Please accept the Privacy Policy to continue.' }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Checked first, before any validation/upload work — same reasoning
      // as llhRegistrations.create (BLOCKERS.md #88): a script fuzzing
      // garbage payloads burns through the same budget as one sending
      // well-formed requests.
      const rateLimit = await checkRateLimit(`classifieds:create:user:${ctx.userId}`, CREATE_LIMIT, CREATE_WINDOW_SECONDS);
      if (!rateLimit.allowed) {
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: `You've posted the maximum number of classifieds for now. Please try again in about ${formatRetryAfter(rateLimit.retryAfterSeconds)}.`,
        });
      }

      if (input.category === 'rooms' && !input.roomConfirmed) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Please confirm the room rules.' });
      if (isRefusedRoom(input.title, input.description) && ['rooms', 'rent'].includes(input.category)) throw new TRPCError({ code: 'BAD_REQUEST', message: ROOM_REFUSED });
      await assertMyUpload(ctx.userId, input.videoUrl);

      const photoUrls: string[] = [];
      // SEO Phase 5.2 -- index-aligned with photoUrls; see classifieds.ts
      // schema's own comment on why this is a parallel array, not a table.
      const photoAltTexts: string[] = [];
      // Classifieds Phase 9.3 — a SHA-256 of each photo's raw bytes,
      // computed here (the only point this mutation ever holds the
      // original buffer) to back the duplicate_photos fraud check.
      // Uploaded photos get a random UUID storage key, so only a
      // content hash — not the URL — can catch a genuine re-upload of
      // the same image across listings. See src/lib/fraud-detection.ts.
      const photoContentHashes: string[] = [];
      for (const photo of input.photos ?? []) {
        const buffer = Buffer.from(photo.dataBase64, 'base64');
        if (buffer.length === 0) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'One of the photos is empty.' });
        }
        if (buffer.length > MAX_PHOTO_BYTES) {
          throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'Each photo must be 2MB or smaller.' });
        }
        photoContentHashes.push(createHash('sha256').update(buffer).digest('hex'));
        const ext = MIME_TO_EXT[photo.contentType];
        const key = `classifieds/${randomUUID()}.${ext}`;
        photoUrls.push(await uploadBuffer(buffer, key, photo.contentType));
        photoAltTexts.push(photo.altText);
      }

      const now = new Date();
      const [created] = await ctx.db
        .insert(classifieds)
        .values({
          posterId: ctx.userId,
          title: input.title,
          category: input.category,
          condition: input.condition,
          price: input.price ?? null,
          description: input.description,
          uaeArea: input.uaeArea,
          photoUrls: photoUrls.length > 0 ? photoUrls : null,
          photoAltTexts: photoAltTexts.length > 0 ? photoAltTexts : null,
          videoUrl: input.videoUrl ?? null,
          contactPhone: input.contactPhone,
          status: 'active',
          // Every listing is shown only after an admin approves it.
          needsReview: true,
          expiresAt: new Date(now.getTime() + LISTING_LIFETIME_MS),
        })
        .returning({ id: classifieds.id });

      // Classifieds Phase 8.3 — first price snapshot, captured
      // regardless of whether a price was actually given (a null
      // snapshot is real history too — "no price set at posting time").
      await ctx.db.insert(priceHistory).values({ classifiedId: created.id, priceSnapshot: input.price ?? null });

      // Classifieds Phase 9.3 — fraud checks run synchronously, right
      // after insert (task 2's own "on-create check" option — this app
      // has no job queue suited to a pre-publish check, and BullMQ's
      // only existing use is post-signup email, an async fire-and-forget
      // that doesn't need to gate visibility the way this does).
      await runCreateTimeFraudChecks(
        ctx.db,
        { id: created.id, posterId: ctx.userId, category: input.category, price: input.price ?? null, title: input.title, description: input.description },
        photoContentHashes
      );

      await invalidateListingCaches();
      // Profile Enhancement Phase 2.6 — "First Post"/"Community
      // Champion"/"Super Contributor" all key off classifieds count.
      await awardBadgesForUser(ctx.db, ctx.userId);
      return created;
    }),

  // Classifieds Phase 6 — bulk upload for prolific sellers. Input is a
  // loose `z.unknown()` array, NOT `bulkRowSchema.array()` — a strict
  // array schema would reject the *entire* request on the first bad row,
  // which defeats the brief's own "return status (success/error) per
  // row" requirement. Each row is validated individually inside the loop
  // instead, so one bad row doesn't sink the rest of a real seller's
  // batch. See BLOCKERS.md.
  //
  // Row shape mirrors the brief's literal CSV columns (title, category,
  // price, description, area, condition) — deliberately omits photos (a
  // bulk CSV/JSON upload has no file attachments) and contactPhone (not
  // in the brief's column list, but NOT NULL on the table) — resolved
  // once from the caller's own member profile instead of forcing every
  // row to repeat the same number. See BLOCKERS.md.
  bulkCreate: protectedProcedure
    .input(z.object({ rows: z.array(z.unknown()).min(1).max(MAX_BULK_ROWS_PER_REQUEST) }))
    .mutation(async ({ ctx, input }) => {
      const [member] = await ctx.db
        .select({ phone: members.phone, whatsapp: members.whatsapp })
        .from(members)
        .where(eq(members.userId, ctx.userId))
        .limit(1);
      const contactPhone = member?.whatsapp || member?.phone;
      if (!contactPhone) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Add a phone or WhatsApp number to your member profile before bulk uploading.',
        });
      }

      // Checked before any row validation/insert work — same fail-fast
      // reasoning as `create`'s own rate limit above (BLOCKERS.md #88): a
      // batch that's going to be rejected shouldn't still touch the DB
      // per row first. Consumes the full `rows.length` from the daily
      // budget even if some rows go on to fail validation below — same
      // "a script fuzzing garbage payloads burns the same budget as a
      // well-formed request" reasoning as `create`, applied per-batch
      // instead of per-call. See BLOCKERS.md.
      const rateLimit = await checkRateLimit(
        `classifieds:bulk:day:user:${ctx.userId}`,
        BULK_DAILY_LIMIT,
        BULK_DAILY_WINDOW_SECONDS,
        input.rows.length
      );
      if (!rateLimit.allowed) {
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: `Daily bulk upload limit (${BULK_DAILY_LIMIT}/day) reached. Try again in about ${formatRetryAfter(rateLimit.retryAfterSeconds)}.`,
        });
      }

      const now = new Date();
      const results: Array<{ row: number; status: 'success' | 'error'; id?: string; message?: string }> = [];

      for (let i = 0; i < input.rows.length; i++) {
        const parsed = bulkRowSchema.safeParse(input.rows[i]);
        if (!parsed.success) {
          results.push({ row: i + 1, status: 'error', message: parsed.error.issues[0]?.message ?? 'Invalid row.' });
          continue;
        }
        try {
          const [created] = await ctx.db
            .insert(classifieds)
            .values({
              posterId: ctx.userId,
              title: parsed.data.title,
              category: parsed.data.category,
              condition: parsed.data.condition,
              price: parsed.data.price ?? null,
              description: parsed.data.description,
              uaeArea: parsed.data.area,
              contactPhone,
              status: 'active',
              needsReview: true,
              expiresAt: new Date(now.getTime() + LISTING_LIFETIME_MS),
            })
            .returning({ id: classifieds.id });
          results.push({ row: i + 1, status: 'success', id: created!.id });
        } catch (err) {
          results.push({ row: i + 1, status: 'error', message: err instanceof Error ? err.message : 'Could not create this listing.' });
        }
      }

      const created = results.filter((r) => r.status === 'success').length;
      // Unbriefed but necessary: this also creates listings (just N at
      // once instead of one), so it needs the same cache flush as
      // `create` — skipped only when every row in the batch failed.
      if (created > 0) await invalidateListingCaches();

      return {
        results,
        created,
        failed: results.filter((r) => r.status === 'error').length,
      };
    }),

  // Classifieds Phase 9.2 — owner-only, feeds the "who bought it?"
  // picker in MarkSoldButton. Sourced from Phase 9.1's `conversations`
  // (this app has no checkout/payment flow to source a buyer from
  // otherwise) — every distinct buyer who's messaged the seller about
  // this specific listing.
  getListingBuyers: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [listing] = await ctx.db.select({ posterId: classifieds.posterId }).from(classifieds).where(eq(classifieds.id, input.id)).limit(1);
      if (!listing || listing.posterId !== ctx.userId) throw new TRPCError({ code: 'NOT_FOUND', message: 'Listing not found' });

      return ctx.db
        .select({ buyerId: conversations.buyerId, buyerName: user.name })
        .from(conversations)
        .innerJoin(user, eq(user.id, conversations.buyerId))
        .where(eq(conversations.listingId, input.id));
    }),

  // Owner-only — checked against ctx.userId, not just "any signed-in
  // user." A non-owner gets the same NOT_FOUND as a nonexistent id
  // rather than a distinguishing FORBIDDEN, so this can't be used to
  // probe which ids exist.
  markSold: protectedProcedure
    .input(z.object({ id: z.string().uuid(), buyerId: z.string().min(1).optional() }))
    .mutation(async ({ ctx, input }) => {
      const [updated] = await ctx.db
        .update(classifieds)
        .set({ status: 'sold', updatedAt: new Date() })
        .where(and(eq(classifieds.id, input.id), eq(classifieds.posterId, ctx.userId)))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Listing not found' });

      // Classifieds Phase 9.2 — resolve the buyer from `conversations`,
      // same source as getListingBuyers above. An explicit `buyerId`
      // must match a real conversation participant for this listing —
      // not an arbitrary user id — so a transaction can't be fabricated
      // for someone who never actually contacted the seller. With no
      // buyerId given: exactly one conversation auto-selects that buyer;
      // zero conversations marks the listing sold with no transaction
      // record (a real, disclosed gap — e.g. sold via WhatsApp/offline);
      // 2+ conversations requires the caller to specify which one. See
      // BLOCKERS.md.
      const listingConversations = await ctx.db
        .select({ buyerId: conversations.buyerId })
        .from(conversations)
        .where(eq(conversations.listingId, input.id));

      let resolvedBuyerId: string | null = null;
      if (input.buyerId) {
        if (!listingConversations.some((c) => c.buyerId === input.buyerId)) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'That buyer never messaged you about this listing.' });
        }
        resolvedBuyerId = input.buyerId;
      } else if (listingConversations.length === 1) {
        resolvedBuyerId = listingConversations[0].buyerId;
      } else if (listingConversations.length > 1) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Multiple buyers messaged about this listing — specify which one you sold it to.' });
      }

      if (resolvedBuyerId) {
        // onConflictDoNothing on the listingId unique constraint keeps a
        // repeat markSold call (already-sold listing) idempotent rather
        // than throwing on the second attempt.
        await ctx.db
          .insert(transactions)
          .values({ listingId: input.id, buyerId: resolvedBuyerId, sellerId: ctx.userId, status: 'completed' })
          .onConflictDoNothing({ target: transactions.listingId });
      }

      // completionRate is derived from transaction/listing outcomes
      // (see src/lib/seller-performance.ts), so marking a listing sold
      // is one of the triggers — alongside addRating and
      // markTransactionDisputed — that changes this seller's stored
      // performance row.
      await recomputeSellerPerformance(ctx.db, updated.posterId);

      await invalidateListingCaches();
      return { ...updated, transactionCreated: !!resolvedBuyerId };
    }),

  // Classifieds Phase 9.2 — task 5's privacy rule ("buyer/seller can see
  // ... admin can see all; public cannot") as an access check, not just
  // a UI convention: FORBIDDEN (not NOT_FOUND) for a signed-in caller
  // who isn't the seller or an admin, since a seller's own existence is
  // already public (their profile page), only their transaction list
  // isn't — matching adminProcedure's own FORBIDDEN posture elsewhere in
  // this router. "Last 10, chronological" per task 3's own wording — a
  // flat cap, not full pagination, since a per-seller sales history is
  // small enough that a deeper page 2 isn't worth the extra UI yet.
  getSellerTransactions: protectedProcedure
    .input(z.object({ sellerId: z.string().min(1).optional() }))
    .query(async ({ ctx, input }) => {
      const sellerId = input.sellerId ?? ctx.userId;
      if (sellerId !== ctx.userId && ctx.session.user.role !== 'admin') {
        throw new TRPCError({ code: 'FORBIDDEN', message: "You can't view this seller's transaction history." });
      }

      return ctx.db
        .select({
          id: transactions.id,
          listingId: transactions.listingId,
          listingTitle: classifieds.title,
          buyerId: transactions.buyerId,
          buyerName: user.name,
          status: transactions.status,
          completedAt: transactions.completedAt,
          transactionNotes: transactions.transactionNotes,
        })
        .from(transactions)
        .innerJoin(classifieds, eq(classifieds.id, transactions.listingId))
        .innerJoin(user, eq(user.id, transactions.buyerId))
        .where(eq(transactions.sellerId, sellerId))
        .orderBy(desc(transactions.completedAt))
        .limit(10);
    }),

  // Same NOT_FOUND-not-FORBIDDEN posture as messages.getMessages — a
  // specific transaction id's existence is sensitive (unlike a seller's
  // list above), so a non-participant can't distinguish "doesn't exist"
  // from "not yours."
  getTransactionDetail: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({
          id: transactions.id,
          listingId: transactions.listingId,
          listingTitle: classifieds.title,
          buyerId: transactions.buyerId,
          sellerId: transactions.sellerId,
          status: transactions.status,
          completedAt: transactions.completedAt,
          transactionNotes: transactions.transactionNotes,
        })
        .from(transactions)
        .innerJoin(classifieds, eq(classifieds.id, transactions.listingId))
        .where(eq(transactions.id, input.id))
        .limit(1);

      const isParticipantOrAdmin = row && (row.buyerId === ctx.userId || row.sellerId === ctx.userId || ctx.session.user.role === 'admin');
      if (!row || !isParticipantOrAdmin) throw new TRPCError({ code: 'NOT_FOUND', message: 'Transaction not found' });
      return row;
    }),

  // Task 3's "mark as disputed if any issue" — either participant can
  // raise it (a buyer flagging a bad sale is just as real a signal as a
  // seller doing so), not seller-only. Only 'completed' -> 'disputed' is
  // wired this phase; 'cancelled' has no mutation setting it yet (see
  // the enum's own comment in schema/enums.ts).
  markTransactionDisputed: protectedProcedure
    .input(z.object({ id: z.string().uuid(), notes: z.string().trim().max(1000).optional() }))
    .mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db.select().from(transactions).where(eq(transactions.id, input.id)).limit(1);
      if (!existing || (existing.buyerId !== ctx.userId && existing.sellerId !== ctx.userId)) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Transaction not found' });
      }

      const [updated] = await ctx.db
        .update(transactions)
        .set({ status: 'disputed', transactionNotes: input.notes ?? existing.transactionNotes })
        .where(eq(transactions.id, input.id))
        .returning();

      // A disputed sale should pull down the seller's completionRate —
      // same trigger reasoning as markSold/addRating above.
      await recomputeSellerPerformance(ctx.db, existing.sellerId);

      return updated;
    }),

  // Dashboard-backing (Phase: User Dashboard) — every status, not just
  // active, so the owner sees their sold/expired listings too. Scoped to
  // ctx.userId with no id input at all, so there's no id-guessing
  // surface here the way there is on markSold/update/delete.
  myListings: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db
      .select()
      .from(classifieds)
      .where(eq(classifieds.posterId, ctx.userId))
      .orderBy(desc(classifieds.createdAt))
      .limit(50);
  }),

  // Classifieds Phase 6 — seller analytics dashboard. Same ctx.userId
  // scoping as myListings, no id input, no cross-seller data exposure.
  // Every aggregate here comes from columns that already exist
  // (classifieds.viewCount/createdAt, favorites.createdAt,
  // classifiedRatings.rating) — no new table, matching the brief's own
  // "no migrations needed."
  //
  // One place that constrains what's real: viewCount (Classifieds Phase
  // 2) is a lifetime running counter incremented on each detail-page
  // load, not a timestamped per-view event — there is no log to derive a
  // genuine "views per day" series from, and the brief's chart is
  // explicitly optional. Rather than fabricate a daily breakdown of a
  // number that isn't tracked by day, the chart below uses two series
  // that ARE real per-day data (classifieds.createdAt and
  // favorites.createdAt): new listings posted per day, and saves
  // received per day. Lifetime totalViews is still surfaced as a
  // top-line stat. See BLOCKERS.md.
  getSellerAnalytics: protectedProcedure.query(async ({ ctx }) => {
    const [totals] = await ctx.db
      .select({
        totalPosted: count(),
        active: sql<number>`count(*) filter (where ${classifieds.status} = 'active' and ${classifieds.expiresAt} >= now())`,
        postedToday: sql<number>`count(*) filter (where ${classifieds.createdAt} >= date_trunc('day', now()))`,
        totalViews: sql<number>`coalesce(sum(${classifieds.viewCount}), 0)`,
      })
      .from(classifieds)
      .where(eq(classifieds.posterId, ctx.userId));

    const [savesRow] = await ctx.db
      .select({ totalSaves: count() })
      .from(favorites)
      .innerJoin(classifieds, eq(classifieds.id, favorites.classifiedId))
      .where(eq(classifieds.posterId, ctx.userId));

    const [ratingRow] = await ctx.db
      .select({ avgRating: avg(classifiedRatings.rating), ratingCount: count() })
      .from(classifiedRatings)
      .innerJoin(classifieds, eq(classifieds.id, classifiedRatings.listingId))
      .where(eq(classifieds.posterId, ctx.userId));

    const trending = await ctx.db
      .select({
        id: classifieds.id,
        title: classifieds.title,
        category: classifieds.category,
        price: classifieds.price,
        uaeArea: classifieds.uaeArea,
        condition: classifieds.condition,
        photoUrls: classifieds.photoUrls,
        photoAltTexts: classifieds.photoAltTexts,
        viewCount: classifieds.viewCount,
        status: classifieds.status,
      })
      .from(classifieds)
      .where(and(eq(classifieds.posterId, ctx.userId), eq(classifieds.status, 'active'), notExpired))
      .orderBy(desc(classifieds.viewCount), desc(classifieds.createdAt))
      .limit(3);

    // Zero-filled 30-day date spine via generate_series — a day with no
    // activity comes back as a real 0, not a missing point the chart
    // would otherwise have to skip/interpolate. No query-builder
    // equivalent to generate_series exists in Drizzle, hence the raw
    // `sql` escape hatch (same one health.ts already uses for `select 1`)
    // rather than the normal `.select()`/`.where()` builder. ctx.userId
    // is interpolated as a plain value, not string-concatenated — Drizzle
    // auto-parameterizes it, same safe pattern audited in
    // SECURITY_AUDIT.md §5. See BLOCKERS.md.
    const dailySeriesRows = await ctx.db.execute<{ day: string; listings_posted: number; saves: number }>(sql`
      select
        gs.day::date as day,
        coalesce(l.cnt, 0)::int as listings_posted,
        coalesce(f.cnt, 0)::int as saves
      from generate_series(current_date - interval '29 days', current_date, interval '1 day') as gs(day)
      left join (
        select date_trunc('day', ${classifieds.createdAt})::date as day, count(*) as cnt
        from ${classifieds}
        where ${classifieds.posterId} = ${ctx.userId}
        group by 1
      ) l on l.day = gs.day
      left join (
        select date_trunc('day', ${favorites.createdAt})::date as day, count(*) as cnt
        from ${favorites}
        inner join ${classifieds} on ${classifieds.id} = ${favorites.classifiedId}
        where ${classifieds.posterId} = ${ctx.userId}
        group by 1
      ) f on f.day = gs.day
      order by gs.day
    `);

    return {
      totalPosted: Number(totals?.totalPosted ?? 0),
      active: Number(totals?.active ?? 0),
      postedToday: Number(totals?.postedToday ?? 0),
      totalViews: Number(totals?.totalViews ?? 0),
      totalSaves: Number(savesRow?.totalSaves ?? 0),
      avgRating: ratingRow?.avgRating != null ? Number(ratingRow.avgRating) : null,
      ratingCount: Number(ratingRow?.ratingCount ?? 0),
      trending,
      dailySeries: dailySeriesRows.map((r) => ({
        date: r.day,
        listingsPosted: Number(r.listings_posted),
        saves: Number(r.saves),
      })),
    };
  }),

  // Owner-editable content fields — same ownership WHERE-clause pattern
  // as markSold (id AND posterId=ctx.userId, NOT_FOUND on mismatch, not
  // FORBIDDEN). Status changes go through markSold specifically, not
  // this — keeps "mark as sold" as one deliberate action rather than a
  // side effect of a general edit.
  update: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        title: z.string().max(1200).transform(stripTags).pipe(z.string().trim().min(2).max(200)).optional(),
        category: z.enum(CLASSIFIED_CATEGORY_VALUES).optional(),
        condition: z.enum(CLASSIFIED_CONDITION_VALUES).optional(),
        price: z.number().int().min(0).nullable().optional(),
        description: z.string().max(5000).transform(stripTags).pipe(z.string().trim().min(10).max(4000)).optional(),
        uaeArea: z.enum(UAE_AREA_VALUES).optional(),
        contactPhone: z.string().trim().min(6).max(30).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...patch } = input;
      const [before] = await ctx.db.select({ status: classifieds.status, needsReview: classifieds.needsReview, category: classifieds.category, title: classifieds.title, description: classifieds.description }).from(classifieds).where(and(eq(classifieds.id, id), eq(classifieds.posterId, ctx.userId))).limit(1);
      const category = patch.category ?? before?.category;
      if (before && category !== before.category && category === 'rooms') throw new TRPCError({ code: 'BAD_REQUEST', message: 'Please post a room as a new listing.' });
      if ((category === 'rooms' || category === 'rent') && isRefusedRoom(patch.title ?? before?.title, patch.description ?? before?.description)) throw new TRPCError({ code: 'BAD_REQUEST', message: ROOM_REFUSED });
      const [updated] = await ctx.db
        .update(classifieds)
        // A changed listing goes back to the admin. One that was refused (closed while waiting) gets a new chance.
        .set({ ...patch, needsReview: true, ...(before?.status === 'expired' && before.needsReview ? { status: 'active' as const } : {}), updatedAt: new Date() })
        .where(and(eq(classifieds.id, id), eq(classifieds.posterId, ctx.userId)))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Listing not found' });

      // Classifieds Phase 8.3 — only when this update actually touched
      // price (checked against `undefined`, not truthiness — an
      // explicit `price: null` edit is real history too), not on every
      // unrelated field edit.
      if (input.price !== undefined) {
        await ctx.db.insert(priceHistory).values({ classifiedId: id, priceSnapshot: input.price });
      }

      // Classifieds Phase 9.3 — task 2d's "edited >5 times in 24h."
      await checkEditFrequency(ctx.db, id, updated.title);

      await invalidateListingCaches();
      return updated;
    }),

  // Owner-only delete — same photo/video cleanup as adminDelete.
  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(classifieds)
        .where(and(eq(classifieds.id, input.id), eq(classifieds.posterId, ctx.userId)))
        .returning({ id: classifieds.id, photoUrls: classifieds.photoUrls, videoUrl: classifieds.videoUrl, posterId: classifieds.posterId });

      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Listing not found' });

      for (const url of deleted.photoUrls ?? []) {
        await deleteStoredFile(url);
      }
      if (deleted.videoUrl) await deleteStoredFile(deleted.videoUrl, 'classifieds/');

      // Classifieds Phase 8.2 — an unbriefed but necessary third recompute
      // trigger: deleting a sold/expired listing changes its seller's
      // totalSales/completionRate too (ratings cascade-delete with it via
      // classified_ratings' own FK), so skipping this would let the
      // stored performance row drift stale in a way neither of the
      // brief's two named triggers (rating add, mark sold) would ever fix.
      await recomputeSellerPerformance(ctx.db, deleted.posterId);

      await invalidateListingCaches();
      return { id: deleted.id };
    }),

  // Admin-only from here — role==='admin' enforced by adminProcedure
  // itself (Phase 7 pattern), not just hidden behind the /admin UI. Sees
  // every status and expired listings, not just active ones.
  adminList: adminProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        search: z.string().trim().max(100).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const where = input.search
        ? or(ilike(classifieds.title, `%${input.search}%`), ilike(classifieds.description, `%${input.search}%`))
        : undefined;

      // Classifieds Phase 9.3 — task 3's Risk Score column. A derived
      // per-listing sum, same "GROUP BY in a joined subquery, not the
      // outer SELECT" pattern as `list`'s own `ratingAgg`, so every other
      // selected column here doesn't have to join the outer query's own
      // GROUP BY.
      const riskAgg = ctx.db
        .select({
          listingId: fraudFlags.listingId,
          totalRisk: sql<number>`sum(${fraudFlags.riskScore})`.as('total_risk'),
          flagCount: count().as('flag_count'),
        })
        .from(fraudFlags)
        .groupBy(fraudFlags.listingId)
        .as('risk_agg');

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            classified: classifieds,
            posterMemberId: members.id,
            posterName: members.name,
            posterIsVerified: members.isVerified,
            riskScore: sql<number>`least(100, coalesce(${riskAgg.totalRisk}, 0))`,
            flagCount: sql<number>`coalesce(${riskAgg.flagCount}, 0)`,
          })
          .from(classifieds)
          .leftJoin(members, eq(members.userId, classifieds.posterId))
          .leftJoin(riskAgg, eq(riskAgg.listingId, classifieds.id))
          .where(where)
          .orderBy(desc(classifieds.createdAt))
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(classifieds).where(where),
      ]);

      const total = totalRows[0]?.total ?? 0;
      return {
        items: rows.map((r) => ({
          ...r.classified,
          posterMemberId: r.posterMemberId,
          posterName: r.posterName,
          posterIsVerified: !!r.posterIsVerified,
          riskScore: Number(r.riskScore),
          flagCount: Number(r.flagCount),
        })),
        page: input.page,
        pageSize: ADMIN_PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
      };
    }),

  adminUpdate: adminProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        title: z.string().max(1200).transform(stripTags).pipe(z.string().trim().min(2).max(200)).optional(),
        category: z.enum(CLASSIFIED_CATEGORY_VALUES).optional(),
        condition: z.enum(CLASSIFIED_CONDITION_VALUES).optional(),
        price: z.number().int().min(0).nullable().optional(),
        description: z.string().max(5000).transform(stripTags).pipe(z.string().trim().min(10).max(4000)).optional(),
        uaeArea: z.enum(UAE_AREA_VALUES).optional(),
        contactPhone: z.string().trim().min(6).max(30).optional(),
        status: z.enum(classifiedStatusEnum.enumValues).optional(),
        // Classifieds Phase 9.3 — task 3's "approve" action. Setting it
        // false is how a flagged listing re-enters public search; there's
        // no separate "reject" state distinct from adminDelete (task 3's
        // own "dismiss or delete" pairs a plain field patch with the
        // already-existing delete mutation, not a third status to model).
        needsReview: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...patch } = input;
      const [updated] = await ctx.db
        .update(classifieds)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(classifieds.id, id))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Listing not found' });
      await invalidateListingCaches();
      return updated;
    }),

  // Classifieds Phase 9.3 — task 3's flag-detail view (admin clicks a
  // listing's Risk Score to see why).
  getFraudFlags: adminProcedure
    .input(z.object({ listingId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.select().from(fraudFlags).where(eq(fraudFlags.listingId, input.listingId)).orderBy(desc(fraudFlags.flaggedAt));
    }),

  // Task 3's "manual review option" — recording that a human looked at
  // a specific flag (notes + clearing manualReviewNeeded), distinct from
  // adminUpdate's needsReview (the listing-wide visibility gate). Marking
  // every one of a listing's flags reviewed doesn't itself restore
  // visibility — that's still a deliberate, separate "approve" action —
  // since dismissing one flag as a false positive shouldn't silently
  // waive every other flag on the same listing too.
  adminReviewFraudFlag: adminProcedure
    .input(z.object({ id: z.string().uuid(), adminNotes: z.string().trim().max(1000).optional() }))
    .mutation(async ({ ctx, input }) => {
      const [updated] = await ctx.db
        .update(fraudFlags)
        .set({ manualReviewNeeded: false, adminNotes: input.adminNotes })
        .where(eq(fraudFlags.id, input.id))
        .returning();
      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Flag not found' });
      return updated;
    }),

  // Removes inappropriate listings (Phase brief task 6) — also cleans up
  // any uploaded photos/video, same pattern as gallery.adminDelete.
  adminDelete: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(classifieds)
        .where(eq(classifieds.id, input.id))
        .returning({ id: classifieds.id, photoUrls: classifieds.photoUrls, videoUrl: classifieds.videoUrl });

      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Listing not found' });

      for (const url of deleted.photoUrls ?? []) {
        await deleteStoredFile(url);
      }
      if (deleted.videoUrl) await deleteStoredFile(deleted.videoUrl, 'classifieds/');
      await invalidateListingCaches();
      return { id: deleted.id };
    }),

  // Classifieds Phase 8.2 — reads the stored aggregate row (see
  // src/lib/seller-performance.ts), never computes live: a seller with
  // no rows yet (no ratings, no sales) gets a real zeroed breakdown
  // rather than a 404, since "no track record yet" is a valid state for
  // this page to render, not an error.
  getSellerPerformance: publicProcedure
    .input(z.object({ sellerId: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db.select().from(sellerPerformance).where(eq(sellerPerformance.sellerId, input.sellerId)).limit(1);
      if (!row) return zeroSellerPerformance(input.sellerId);
      return { ...row, maxAchievableScore: 90 };
    }),

  // Task 2's own literal "internal, called after each rating/
  // transaction" — this app has no true internal-only procedure
  // concept (every tRPC procedure is reachable by any client that knows
  // its name), so this is exposed as an ordinary signed-in mutation
  // instead. Safe to expose as-is: recomputing is idempotent and
  // derives entirely from already-public data (ratings, sold status),
  // so there's nothing a caller could manipulate by targeting an
  // arbitrary sellerId — at worst they just force a redundant recompute.
  // The real, automatic triggers are addRating/markSold above; this
  // exists for the same "manual trigger for testing/ops" role as
  // Registration Phase 8.5's emailCampaigns procedures.
  updateSellerPerformance: protectedProcedure
    .input(z.object({ sellerId: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => recomputeSellerPerformance(ctx.db, input.sellerId)),

  // /classifieds/seller/[id] — a seller's active, not-yet-expired
  // listings, same card shape as `list` (reuses ClassifiedCard). Sold/
  // expired listings aren't shown here — a public seller page surfaces
  // what's for sale now, not their full history (myListings already
  // covers that for the seller themselves).
  getSellerListings: publicProcedure
    .input(z.object({ sellerId: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db
        .select({
          id: classifieds.id,
          title: classifieds.title,
          category: classifieds.category,
          price: classifieds.price,
          uaeArea: classifieds.uaeArea,
          condition: classifieds.condition,
          photoUrls: classifieds.photoUrls,
          photoAltTexts: classifieds.photoAltTexts,
          contactPhone: classifieds.contactPhone,
          createdAt: classifieds.createdAt,
        })
        .from(classifieds)
        .where(and(eq(classifieds.posterId, input.sellerId), eq(classifieds.status, 'active'), notExpired, eq(classifieds.needsReview, false)))
        .orderBy(desc(classifieds.createdAt))
        .limit(50);
      return ctx.userId ? rows : rows.map((r) => ({ ...r, contactPhone: null }));
    }),

  // /classifieds/seller/[id]'s reviews section — every review left
  // across this seller's listings, newest first. Reviewer identity is
  // deliberately not surfaced (no existing rating UI in this app shows
  // one — see getListingRating/ClassifiedRating — so this stays
  // consistent rather than introducing reviewer-identity exposure for
  // the first time here).
  getSellerReviews: publicProcedure
    .input(z.object({ sellerId: z.string().min(1), page: z.number().int().min(1).default(1) }))
    .query(async ({ ctx, input }) => {
      const REVIEWS_PAGE_SIZE = 10;
      const where = eq(classifieds.posterId, input.sellerId);
      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            id: classifiedRatings.id,
            rating: classifiedRatings.rating,
            reviewText: classifiedRatings.reviewText,
            createdAt: classifiedRatings.createdAt,
            listingId: classifieds.id,
            listingTitle: classifieds.title,
          })
          .from(classifiedRatings)
          .innerJoin(classifieds, eq(classifieds.id, classifiedRatings.listingId))
          .where(where)
          .orderBy(desc(classifiedRatings.createdAt))
          .limit(REVIEWS_PAGE_SIZE)
          .offset((input.page - 1) * REVIEWS_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(classifiedRatings).innerJoin(classifieds, eq(classifieds.id, classifiedRatings.listingId)).where(where),
      ]);
      const total = totalRows[0]?.total ?? 0;
      return { items: rows, page: input.page, totalPages: Math.max(1, Math.ceil(total / REVIEWS_PAGE_SIZE)), total };
    }),

  // /classifieds/seller/[id]'s header — display name/photo (from
  // `members`, when the seller has a row) plus a "sign in to view
  // contact info" gate identical to the per-listing one on
  // /classifieds/[id], sourced from the seller's single most recent
  // active listing's contactPhone (this schema has no one canonical
  // "seller phone" separate from a listing's own contact field).
  getSellerProfile: publicProcedure
    .input(z.object({ sellerId: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      const [memberRow] = await ctx.db
        .select({ name: members.name, photo: members.photo, isVerified: members.isVerified })
        .from(members)
        .where(eq(members.userId, input.sellerId))
        .limit(1);

      const [recentListing] = await ctx.db
        .select({ contactPhone: classifieds.contactPhone })
        .from(classifieds)
        .where(and(eq(classifieds.posterId, input.sellerId), eq(classifieds.status, 'active'), notExpired, eq(classifieds.needsReview, false)))
        .orderBy(desc(classifieds.createdAt))
        .limit(1);

      return {
        name: memberRow?.name ?? 'Seller',
        photo: memberRow?.photo ?? null,
        isVerified: !!memberRow?.isVerified,
        contactPhone: ctx.session?.user ? (recentListing?.contactPhone ?? null) : null,
        contactInfoVisible: !!ctx.session?.user,
      };
    }),
});
