import { assertMyUpload } from '@/lib/upload-owner';
import { assertNewBusinessContact, lastNine } from '@/server/duplicates';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, asc, count, desc, eq, exists, gte, ilike, inArray, isNotNull, lte, ne, or, sql } from 'drizzle-orm';
import { MAX_GALLERY_PHOTOS } from '@/lib/photo-file';
import { createTRPCRouter, publicProcedure, protectedProcedure, adminProcedure } from '@/server/trpc/trpc';
import { db } from '@/server/db';
import { businesses, businessDocuments, businessLocations, businessOwners, licenses, businessReviews, businessQa, user, caseStudies, services, servicePhotos, serviceAvailability, serviceBookings, members, certifications, products, quoteRequests, quotes, productCategories, businessGoogleProfile, businessFavorites, businessCategories, businessRegistrationDrafts, businessAttributeBadges, reviewHelpfulVotes, businessProfileViews, type LegalAgreements } from '@/server/db/schema';
import { timeToMinutes, generateSlots, dayOfWeekFromDateString } from '@/lib/service-scheduling';
import { BUSINESS_CATEGORY_VALUES, businessStatusEnum, BUSINESS_TYPE_VALUES, BUSINESS_VERIFICATION_LEVEL_VALUES, businessDocumentTypeEnum, SUPPLIER_TYPE_VALUES, CERTIFICATE_CATEGORY_VALUES, MOQ_UNIT_VALUES, UAE_EMIRATE_VALUES, BUSINESS_OWNER_DESIGNATION_VALUES, PRICE_TIER_VALUES } from '@/server/db/schema/enums';
import { AMENITY_VALUES } from '@/lib/business-amenities';
import { uploadBuffer, deleteStoredFile } from '@/lib/storage';
import { savePrivateFile, PrivateUploadError, signedPrivateUrl } from '@/lib/private-storage';
import { suggestBusinessCategory } from '@/lib/ai/business-category-suggester';
import { enforceAiRateLimit } from '@/lib/ai-rate-limit';
import { suggestBusinessCategoryFromTree, type CategoryLeaf } from '@/lib/ai/business-category-tree-suggester';
import { generateBusinessDescription as generateBusinessDescriptionAi } from '@/lib/ai/business-description-generator';
import { isValidIban } from '@/lib/iban-validation';
import { encryptVaultString } from '@/lib/vault-encryption';
import { isValidUaeLicenseNumberFormat, normalizeLicenseNumber } from '@/lib/uae-license-number';
import { isSimilarName } from '@/lib/string-similarity';
import { indexBusiness, deleteBusinessFromIndex } from '@/lib/algolia';
import { BUSINESS_VERIFICATION_STATUS_VALUES } from '@/server/db/schema/enums';
import { resolveRichTextFields } from '@/lib/sanitize-html';
import { mapCategoryTreeToLegacy } from '@/lib/business-category-tree-legacy-map';
import { setBusinessBadge } from '@/lib/badges';
import { recomputeVerificationLevel } from '@/lib/verification-level';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';
import { verifyCaptcha, isCaptchaConfigured } from '@/lib/hcaptcha';
import { computeReviewRiskScore, pickFlaggedReason, formatModerationNotes, LOW_RISK_THRESHOLD, HIGH_RISK_THRESHOLD } from '@/lib/review-spam-detection';
import { sendNotification } from '@/lib/notifications';
import { sendEmail } from '@/lib/email';
import { sendMessage as sendWhatsApp, isWhatsAppConfigured } from '@/lib/whatsapp';
import { isValidNapPhone, formatUaePhone, evaluateNap, normalizeBusinessName } from '@/lib/nap-validation';
import { resolveGmbLink } from '@/lib/citation-tracker';
import { checkBusinessListedAchievement, checkFirstReviewAchievement } from '@/lib/achievements';
import { checkReviewAuthenticity } from '@/lib/ai/review-authenticity-checker';
import { isGmbEnabled, buildGmbAuthorizationUrl } from '@/lib/google-business-profile';
import { performGmbSync, enqueueGmbSync } from '@/server/jobs/gmb-sync';
import { awardBadgesForUser } from '@/lib/badges/award-engine';

const PAGE_SIZE = 12;
const ADMIN_PAGE_SIZE = 30;
const REVIEW_SUBMIT_LIMIT = 10;
const REVIEW_SUBMIT_WINDOW_SECONDS = 60 * 60;
const MAX_LICENSE_UPLOAD_BYTES = 10 * 1024 * 1024;

// Advanced Business Directory Listing Page -- owner-editable structured
// hours, mirroring the free-text `businessHours` field's own optional-
// patch shape (undefined = leave unchanged). "HH:mm" only (no seconds,
// no timezone -- see business-hours.ts's own comment on why all of this
// is interpreted as UAE-local wall-clock time), same 2-3 ranges-per-day
// shape search.ts's `openNowCondition` already assumes.
const timeStringSchema = z.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use 24h HH:mm, e.g. 09:00');
const dayHoursSchema = z.array(z.object({ open: timeStringSchema, close: timeStringSchema })).max(3);
const structuredHoursSchema = z.object({
  sun: dayHoursSchema.optional(),
  mon: dayHoursSchema.optional(),
  tue: dayHoursSchema.optional(),
  wed: dayHoursSchema.optional(),
  thu: dayHoursSchema.optional(),
  fri: dayHoursSchema.optional(),
  sat: dayHoursSchema.optional(),
});

// Business Registration Steps 3-4 — holiday-hours overrides, same
// "HH:mm 24h" reuse as `dayHoursSchema` above.
const holidayHoursSchema = z
  .array(
    z.object({
      date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
      label: z.string().trim().max(100).optional(),
      closed: z.boolean(),
      open: timeStringSchema.optional(),
      close: timeStringSchema.optional(),
    })
  )
  .max(50);

// Business Directory Phase 8.1 — shared by `list`'s ranking/filter and
// nowhere else; a plain TS object plus one raw SQL `CASE` expression
// (Postgres has no implicit ordering over a pgEnum's labels beyond
// their declared order, and relying on that declared order rather than
// an explicit weight would silently break if the enum's own label
// order ever changed) rather than a numeric column, since this is a
// derived ranking weight, not stored data.
const VERIFICATION_LEVEL_RANK: Record<(typeof BUSINESS_VERIFICATION_LEVEL_VALUES)[number], number> = {
  unverified: 0,
  basic: 1,
  advanced: 2,
  premium: 3,
};
const VERIFICATION_LEVEL_WEIGHT_SQL = sql`(case ${businesses.verificationLevel}
  when 'premium' then 3
  when 'advanced' then 2
  when 'basic' then 1
  else 0
end)`;

// Business Directory Phase 1.4 — same per-photo cap category as
// Classifieds' own `MAX_PHOTOS`/`MAX_PHOTO_BYTES`. Generic across every
// business-owned image upload in this router (case study photos,
// Business Directory Phase 1.4; service photos, Phase 2.1) rather than
// one copy per feature.
const MAX_CASE_STUDY_GALLERY_PHOTOS = 8;
const MAX_SERVICE_PHOTOS = 6;
const SERVICE_PAGE_SIZE = 12;
// Business Directory Phase 9.1 -- same per-photo cap category as
// MAX_SERVICE_PHOTOS above (products.productPhotos is a plain jsonb
// array on the row, not a join table, but the upload-size/count limits
// are identical).
const MAX_PRODUCT_PHOTOS = 6;
const PRODUCT_PAGE_SIZE = 12;
const HH_MM_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;
const timeInputSchema = z.string().regex(HH_MM_REGEX, 'Use HH:MM (24-hour)');
const dateInputSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
const MAX_BUSINESS_IMAGE_BYTES = 2 * 1024 * 1024;
const BUSINESS_IMAGE_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};
const CASE_STUDY_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const caseStudySlugSchema = z
  .string()
  .trim()
  .min(3)
  .max(255)
  .regex(CASE_STUDY_SLUG_REGEX, 'Use lowercase letters, numbers, and hyphens only.');
const businessImageInputSchema = z.object({
  filename: z.string().trim().min(1).max(255),
  contentType: z.enum(['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
  dataBase64: z.string().min(1),
});

async function assertCaseStudySlugAvailable(dbClient: typeof db, slug: string, excludeId?: string) {
  const conditions = [eq(caseStudies.slug, slug)];
  if (excludeId) conditions.push(sql`${caseStudies.id} != ${excludeId}`);
  const [existing] = await dbClient.select({ id: caseStudies.id }).from(caseStudies).where(and(...conditions)).limit(1);
  if (existing) throw new TRPCError({ code: 'CONFLICT', message: 'That slug is already in use — choose a different one.' });
}

async function uploadBusinessContentImage(image: z.infer<typeof businessImageInputSchema>, folder: string): Promise<string> {
  const buffer = Buffer.from(image.dataBase64, 'base64');
  if (buffer.length === 0) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Image is empty' });
  if (buffer.length > MAX_BUSINESS_IMAGE_BYTES) {
    throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'Each image must be 2MB or smaller' });
  }
  const ext = BUSINESS_IMAGE_MIME_TO_EXT[image.contentType];
  return uploadBuffer(buffer, `${folder}/${randomUUID()}.${ext}`, image.contentType);
}

// Business Directory Phase 2.1 — `service_photos` is a real separate
// table (task 1's own literal schema), so both `getServices` and
// `getMyServices` need this same one-extra-query-then-group-in-memory
// join, rather than duplicating it twice.
async function attachServicePhotos(dbClient: typeof db, rows: (typeof services.$inferSelect)[]) {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const photos = await dbClient.select().from(servicePhotos).where(inArray(servicePhotos.serviceId, ids));
  const byService = new Map<string, string[]>();
  for (const p of photos) {
    const list = byService.get(p.serviceId) ?? [];
    list.push(p.photoUrl);
    byService.set(p.serviceId, list);
  }
  return rows.map((r) => ({ ...r, photos: byService.get(r.id) ?? [] }));
}

// Same DrizzleQueryError-wrapping gotcha as members.ts's claimHandle
// (Registration Phase 2.4, BLOCKERS.md #113) — the real SQLSTATE lives on
// `.cause.code`, not `.code`, for the postgres-js driver this app uses.
const UNIQUE_VIOLATION = '23505';
function getPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  if ('code' in err && typeof err.code === 'string') return err.code;
  if ('cause' in err && err.cause && typeof err.cause === 'object' && 'code' in err.cause && typeof err.cause.code === 'string') {
    return err.cause.code;
  }
  return undefined;
}

// Same contactInfoVisible pattern as Phase 3's members router (see
// src/server/trpc/routers/members.ts) — reused deliberately, not
// reinvented, per Phase 4 task 6. Business Directory Phase 11.2 —
// extended (not re-designed) to also blank the 3 new sensitive contact
// fields (alternatePhone/alternateEmail/wechatId) the same way as
// phone/whatsapp/email — they're the same kind of direct-contact info,
// so an anonymous visitor gets the same "sign in to view" gate on all
// of them, not a gap where the alternates leak through unblanked.
// `website`/`address`/`postalAddress` stay ungated, same posture this
// function already had for those fields (never blanked here).
function toDetail(full: typeof businesses.$inferSelect, isAuthed: boolean) {
  // The admin team's private notes never leave the server here.
  const row = { ...full, verificationNotes: null, verifiedByAdminId: null };
  if (isAuthed) return { ...row, contactInfoVisible: true as const };
  return {
    ...row,
    phone: null,
    alternatePhone: null,
    whatsapp: null,
    email: null,
    alternateEmail: null,
    wechatId: null,
    contactInfoVisible: false as const,
  };
}

// Business Directory Phase 10.2 — resolves a `categoryId` input to its
// own leaf (`level: 3`) row, or throws. Shared by `addProduct`/
// `updateProduct` below rather than duplicated: both need the exact
// same "must exist, must be a real leaf" validation plus the row's own
// `name` for the free-text `category` auto-populate (see that column's
// own comment in products.ts). Products are only ever assigned to
// Level 3 categories — this taxonomy's own seed (see migration 0056)
// guarantees every Level 1/2 row always has children, so "leaf" and
// "level 3" are the same set of rows for this data; a non-leaf
// `categoryId` is a caller error, not a valid structured assignment,
// hence `BAD_REQUEST` rather than silently accepting it.
async function resolveLeafCategory(categoryId: string): Promise<{ id: string; name: string }> {
  const [row] = await db
    .select({ id: productCategories.id, name: productCategories.name, level: productCategories.level })
    .from(productCategories)
    .where(eq(productCategories.id, categoryId))
    .limit(1);
  if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Category not found' });
  if (row.level !== 3) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Products can only be assigned to a leaf (Level 3) category' });
  return row;
}

// Advanced Business Registration Form, round 2 — a `business_categories`
// analog to `resolveLeafCategory` above, but deliberately looser: unlike
// `productCategories` (where every Level 1/2 row is guaranteed to have
// children — see that function's own comment), this task's own literal
// seed tree has 11 of its 12 Level 2 nodes with NO Level 3 children at
// all (only Restaurant does), so a "leaf" here can legitimately be
// Level 2 or Level 3 — accepting any row that either has no children or
// is Level 3 outright, rather than hardcoding "must be level 3."  Also
// walks the row's own parent chain up to its Level 1 ancestor and
// returns that ancestor's slug, since `registerBusiness`/
// `updateMyBusiness` need it to derive the required legacy `category`
// enum value via `mapCategoryTreeToLegacy` (business-category-tree-
// legacy-map.ts).
async function resolveBusinessCategoryAndLegacy(categoryId: string): Promise<{ id: string; name: string; level1Slug: string; legacyCategory: (typeof BUSINESS_CATEGORY_VALUES)[number] }> {
  const allRows = await db.select({ id: businessCategories.id, name: businessCategories.name, slug: businessCategories.slug, parentId: businessCategories.parentId, level: businessCategories.level }).from(businessCategories);
  const byId = new Map(allRows.map((r) => [r.id, r]));
  const row = byId.get(categoryId);
  if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Category not found' });

  const hasChildren = allRows.some((r) => r.parentId === row.id);
  if (row.level < 3 && hasChildren) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'Pick a specific sub-category, not a parent group.' });
  }

  let cursor = row;
  while (cursor.parentId) {
    const parent = byId.get(cursor.parentId);
    if (!parent) break;
    cursor = parent;
  }
  return { id: row.id, name: row.name, level1Slug: cursor.slug, legacyCategory: mapCategoryTreeToLegacy(cursor.slug) };
}

export const businessesRouter = createTRPCRouter({
  list: publicProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        search: z.string().trim().max(100).optional(),
        category: z.enum(BUSINESS_CATEGORY_VALUES).optional(),
        // Business Directory Phase 1.3 task 4's own "optional" filter —
        // a plain checkbox, not a full sort-by-rating feature (task 1's
        // migration never added a numeric avg-rating column to sort by,
        // only the badges array itself).
        topRatedOnly: z.boolean().optional(),
        // Business Directory Phase 2.1 task 4 — filters to businesses
        // with at least one *active* service matching all given
        // criteria together (an EXISTS subquery, not a join — this is a
        // business-list filter, not a per-service listing, so a
        // matching business should appear once regardless of how many
        // of its services match).
        serviceName: z.string().trim().max(200).optional(),
        serviceCategory: z.string().trim().max(120).optional(),
        minPrice: z.number().min(0).optional(),
        maxPrice: z.number().min(0).optional(),
        // Business Directory Phase 8.1 task 4 — "filters by verification
        // level (Premium / Advanced / Basic)." Implemented as a minimum
        // threshold (matching businesses at this tier or higher), not an
        // exact-tier match — a visitor filtering for "Advanced" almost
        // certainly still wants to see Premium businesses too, the same
        // way `topRatedOnly` above is an inclusive checkbox rather than
        // an exclusive one. See BLOCKERS.md.
        minVerificationLevel: z.enum(BUSINESS_VERIFICATION_LEVEL_VALUES).optional(),
        // Business Directory Phase 8.2 task 3 — "search/filter by supplier
        // type" folded into this procedure's own filter surface rather than
        // only existing on the dedicated `getSuppliersByType` below (see
        // that procedure's own comment) — matches how `minVerificationLevel`
        // above and `topRatedOnly` already work as optional filters here.
        // Any-of match (OR, not AND) across the given types — a visitor
        // checking both "Distributor" and "Wholesaler" almost certainly
        // wants businesses that are either, not only businesses that are
        // both.
        supplierTypes: z.array(z.enum(SUPPLIER_TYPE_VALUES)).max(SUPPLIER_TYPE_VALUES.length).optional(),
        // Business Directory Phase 9.3 task 4 — "Bulk order specialists"
        // filter, same optional-boolean-checkbox convention as
        // `topRatedOnly` above (a plain `eq` condition added to the
        // `where` array when set, not a three-state filter).
        bulkOrderOnly: z.boolean().optional(),
        // Business Directory Phase 10.1 task 4 -- "?emirate=dubai&city=
        // downtown filters via URL." Folded into this procedure's own
        // filter surface, same convention as every other optional filter
        // above -- `city` maps to the existing free-text `area` column
        // (no separate city taxonomy exists anywhere on `businesses`).
        // Matched case-insensitively against the stored free text
        // (`ilike` with no wildcard = case-insensitive exact match), not
        // a strict `=`, since real data doesn't reliably match one
        // canonical spelling/casing. See BLOCKERS.md #156.
        emirate: z.enum(UAE_EMIRATE_VALUES).optional(),
        city: z.string().trim().max(120).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [eq(businesses.status, 'published')];
      if (input.category) conditions.push(eq(businesses.category, input.category));
      if (input.emirate) conditions.push(ilike(businesses.emirate, input.emirate));
      if (input.city) conditions.push(ilike(businesses.area, input.city));
      if (input.topRatedOnly) conditions.push(sql`${businesses.reviewBadges} @> '[{"type":"top_rated"}]'::jsonb`);
      if (input.minVerificationLevel && input.minVerificationLevel !== 'unverified') {
        conditions.push(sql`${VERIFICATION_LEVEL_WEIGHT_SQL} >= ${VERIFICATION_LEVEL_RANK[input.minVerificationLevel]}`);
      }
      if (input.supplierTypes && input.supplierTypes.length > 0) {
        conditions.push(
          or(...input.supplierTypes.map((t) => sql`${businesses.supplierTypes} @> ${JSON.stringify([t])}::jsonb`))!
        );
      }
      if (input.bulkOrderOnly) {
        conditions.push(eq(businesses.bulkOrderCapable, true));
      }
      if (input.search) {
        const term = `%${input.search}%`;
        // Business Directory Phase 9.1 -- task 4's own literal
        // "site-wide search... e.g. 'Stainless Steel Pipes' returns
        // matching products + businesses" reconciled as extending this
        // existing `search` param's own OR clause with an EXISTS
        // subquery against `products`, not a new cross-entity search
        // router -- no unified/global search endpoint exists anywhere
        // in this codebase (checked root.ts and every router's own
        // local search/list filtering) and inventing one was out of
        // scope for a single 50-line-prompt feature. See BLOCKERS.md
        // #153. A business surfaces once even if several of its
        // products match (EXISTS, not a join), same reasoning the
        // `serviceName` EXISTS block below already uses -- this is a
        // list-of-businesses filter, not a list of products.
        conditions.push(
          or(
            ilike(businesses.name, term),
            ilike(businesses.description, term),
            ilike(businesses.area, term),
            exists(
              ctx.db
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
      if (input.serviceName || input.serviceCategory || input.minPrice != null || input.maxPrice != null) {
        const serviceConditions = [eq(services.businessId, businesses.id), eq(services.isActive, true)];
        if (input.serviceName) serviceConditions.push(ilike(services.name, `%${input.serviceName}%`));
        if (input.serviceCategory) serviceConditions.push(ilike(services.category, `%${input.serviceCategory}%`));
        if (input.minPrice != null) serviceConditions.push(gte(services.price, String(input.minPrice)));
        if (input.maxPrice != null) serviceConditions.push(lte(services.price, String(input.maxPrice)));
        conditions.push(exists(ctx.db.select({ id: services.id }).from(services).where(and(...serviceConditions))));
      }
      const where = and(...conditions);

      // Business Directory Phase 1.4 task 4 — "X Case Studies" teaser
      // count, published only (same "GROUP BY in a joined subquery"
      // pattern as `classifieds.adminList`'s own `riskAgg`).
      const caseStudyAgg = ctx.db
        .select({ businessId: caseStudies.businessId, total: count().as('case_study_total') })
        .from(caseStudies)
        .where(eq(caseStudies.isPublished, true))
        .groupBy(caseStudies.businessId)
        .as('case_study_agg');

      // Business Directory Phase 8.3 -- three more joined-subquery
      // aggregates, same "GROUP BY in a joined subquery" pattern as
      // caseStudyAgg right above, so the directory grid's own credential
      // chips (Est. year, N Certifications, rating, N Products) come
      // from this one row per card instead of a per-card
      // getCredentialsSummary waterfall. certificationAgg backs "Number
      // of certifications"; reviewAgg backs both the star rating and
      // the review count in one pass, approved reviews only, same
      // filter getRatingSummary already uses.
      //
      // Business Directory Phase 9.1 -- productAgg switched from
      // counting active `services` rows (Phase 8.3's own flagged
      // proxy, "revisit once a real products table exists") to
      // counting active `products` rows now that a dedicated table
      // exists. See BLOCKERS.md #153.
      const certificationAgg = ctx.db
        .select({ businessId: certifications.businessId, total: count().as('certification_total') })
        .from(certifications)
        .groupBy(certifications.businessId)
        .as('certification_agg');

      const productAgg = ctx.db
        .select({ businessId: products.businessId, total: count().as('product_total') })
        .from(products)
        .where(eq(products.isActive, true))
        .groupBy(products.businessId)
        .as('product_agg');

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

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            id: businesses.id,
            name: businesses.name,
            logoUrl: businesses.logoUrl,
            logoAltText: businesses.logoAltText,
            category: businesses.category,
            area: businesses.area,
            isFeatured: businesses.isFeatured,
            reviewBadges: businesses.reviewBadges,
            verificationLevel: businesses.verificationLevel,
            supplierTypes: businesses.supplierTypes,
            caseStudyCount: sql<number>`coalesce(${caseStudyAgg.total}, 0)`,
            // Business Directory Phase 8.3 -- credential summary fields,
            // threaded directly into this row shape (not a second
            // per-card query) so BusinessCard's own credential chips are
            // free. `foundedYear`/`employeeCount` are plain columns;
            // the other three come from the aggregates just above.
            foundedYear: businesses.foundedYear,
            employeeCount: businesses.employeeCount,
            certificationCount: sql<number>`coalesce(${certificationAgg.total}, 0)`,
            productCount: sql<number>`coalesce(${productAgg.total}, 0)`,
            avgRating: reviewAgg.avgRating,
            reviewCount: sql<number>`coalesce(${reviewAgg.total}, 0)`,
          })
          .from(businesses)
          .leftJoin(caseStudyAgg, eq(caseStudyAgg.businessId, businesses.id))
          .leftJoin(certificationAgg, eq(certificationAgg.businessId, businesses.id))
          .leftJoin(productAgg, eq(productAgg.businessId, businesses.id))
          .leftJoin(reviewAgg, eq(reviewAgg.businessId, businesses.id))
          .where(where)
          // Task 5 — "prioritize verified businesses in search results
          // (higher ranking)." `isFeatured` still wins outright (an
          // admin manually featuring a business is a stronger, deliberate
          // signal than an automatically-computed tier), then tier rank
          // high-to-low, then the existing alphabetical tiebreak.
          .orderBy(desc(businesses.isFeatured), desc(VERIFICATION_LEVEL_WEIGHT_SQL), asc(businesses.name))
          .limit(PAGE_SIZE)
          .offset((input.page - 1) * PAGE_SIZE),
        ctx.db.select({ total: count() }).from(businesses).where(where),
      ]);

      const total = totalRows[0]?.total ?? 0;
      return {
        items: rows.map((r) => ({
          ...r,
          caseStudyCount: Number(r.caseStudyCount),
          certificationCount: Number(r.certificationCount),
          productCount: Number(r.productCount),
          avgRating: r.avgRating != null ? Number(r.avgRating) : null,
          reviewCount: Number(r.reviewCount),
        })),
        page: input.page,
        pageSize: PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      };
    }),

  getById: publicProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select()
        .from(businesses)
        .where(and(eq(businesses.id, input.id), eq(businesses.status, 'published')))
        .limit(1);

      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });

      // Registration Phase 7.4 — `views` existed on this table since
      // Phase 4 but was never actually incremented anywhere (checked via
      // a full-codebase grep before writing this); every business had
      // been stuck at 0 the whole time. Same increment-on-read pattern
      // events/jobs/news already use.
      await ctx.db
        .update(businesses)
        .set({ views: sql`${businesses.views} + 1` })
        .where(eq(businesses.id, input.id));
      // FEATURE: Business Analytics Dashboard — same call site as the
      // lifetime counter increment right above, additive: this event
      // row is what gives the owner's dashboard a real daily chart,
      // which a single incrementing counter can't provide on its own.
      await ctx.db.insert(businessProfileViews).values({ businessId: input.id });

      return toDetail(row, !!ctx.session?.user);
    }),

  // Animations & Real-time Phase 1 — "live view counter" polling
  // target. Deliberately NOT the same call as `getById`: `getById`
  // increments `views` on every read (see the comment right above),
  // so a client polling it every ~20s to animate the counter would
  // itself inflate the very number it's displaying — checked this
  // before wiring the counter up client-side, same "investigate before
  // reusing" posture as the nginx findings in Optimization Phase 4/
  // Advanced Optimization Phase 1. This is a plain, side-effect-free
  // select; the one real new endpoint this phase adds. See BLOCKERS.md
  // #244.
  getViewCount: publicProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db.select({ views: businesses.views }).from(businesses).where(eq(businesses.id, input.id)).limit(1);
      return { views: row?.views ?? 0 };
    }),

  // Registration Phase 4.2 task 2 — "public, shows current status +
  // notes if rejected." Status alone is harmless (the directory already
  // shows a "Verified"/"Under Review" state publicly per task 3), but
  // `verificationNotes` can carry specific admin commentary about a
  // real business ("your license number doesn't match," etc.) — that's
  // only the owner's business, not anyone who happens to load this
  // page, so notes are restricted to `ctx.userId === ownerId`, same
  // "public procedure, selectively gated sensitive field" shape as
  // every contactInfoVisible-style check elsewhere in this codebase.
  // Deliberately not filtered to `status: 'published'` like getById —
  // an owner checking on their still-`draft`, still-`pending` business
  // is the main use case.
  getVerificationStatus: publicProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({
          verificationStatus: businesses.verificationStatus,
          verificationNotes: businesses.verificationNotes,
          ownerId: businesses.ownerId,
          // Business Directory Phase 8.1 task 3 — "business.getVerificationStatus"
          // extended (not duplicated) with the tier fields task 1's
          // migration added.
          verificationLevel: businesses.verificationLevel,
          verificationCheckedAt: businesses.verificationCheckedAt,
          addressVerifiedAt: businesses.addressVerifiedAt,
        })
        .from(businesses)
        .where(eq(businesses.id, input.businessId))
        .limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });

      const isOwner = !!ctx.userId && ctx.userId === row.ownerId;

      // Owner-only, same "public procedure, selectively gated sensitive
      // field" shape as `notes` right below — a list of exactly which
      // documents have been submitted (filenames aside, the storage
      // path alone can reveal upload timing) is only the owner's
      // business.
      const documents = isOwner
        ? (
            await ctx.db
              .select({ id: businessDocuments.id, documentType: businessDocuments.documentType, fileUrl: businessDocuments.fileUrl, uploadDate: businessDocuments.uploadDate })
              .from(businessDocuments)
              .where(eq(businessDocuments.businessId, input.businessId))
              .orderBy(desc(businessDocuments.uploadDate))
          ).map((d) => ({ ...d, fileUrl: signedPrivateUrl(d.fileUrl, ctx.userId ?? '') ?? '' }))
        : [];

      return {
        status: row.verificationStatus,
        notes: isOwner ? row.verificationNotes : null,
        level: row.verificationLevel,
        checkedAt: row.verificationCheckedAt,
        addressVerifiedAt: row.addressVerifiedAt,
        documents,
      };
    }),

  // Business Directory Phase 8.1 task 3 — "business.requestVerification
  // (submit docs)." Owner-only, reuses uploadLicense's exact upload
  // pattern (uploadBuffer, business-documents/{uuid}.{ext} key, the same
  // 10MB cap) rather than a second upload pipeline. OCR only runs for
  // `documentType: 'license'` — running OCR (built for license fields)
  // against a VAT certificate or generic registration doc would produce
  // meaningless extracted fields, so non-license uploads are stored as a
  // plain row with no `ocrExtractedData`.
  requestVerification: protectedProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        documents: z
          .array(
            z.object({
              documentType: z.enum(businessDocumentTypeEnum.enumValues),
              file: z.object({
                filename: z.string().trim().min(1).max(255),
                contentType: z.enum(['image/jpeg', 'image/png']),
                dataBase64: z.string().min(1),
              }),
            })
          )
          .min(1)
          .max(10),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId, verificationStatus: businesses.verificationStatus }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      const inserted = [];
      for (const doc of input.documents) {
        const buffer = Buffer.from(doc.file.dataBase64, 'base64');
        if (buffer.length === 0) throw new TRPCError({ code: 'BAD_REQUEST', message: 'File is empty' });
        if (buffer.length > MAX_LICENSE_UPLOAD_BYTES) {
          throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'Each file must be 10MB or smaller' });
        }

        let fileUrl: string;
        try {
          fileUrl = (await savePrivateFile(buffer, { folder: 'business-documents', maxBytes: MAX_LICENSE_UPLOAD_BYTES, allowed: ['image/jpeg', 'image/png'] })).ref;
        } catch (e) {
          if (e instanceof PrivateUploadError) throw new TRPCError({ code: e.status === 413 ? 'PAYLOAD_TOO_LARGE' : 'BAD_REQUEST', message: e.message });
          throw e;
        }

        const [row] = await ctx.db
          .insert(businessDocuments)
          .values({ businessId: input.businessId, documentType: doc.documentType, fileUrl })
          .returning();
        inserted.push(row);
      }

      // Task 3's own "submit docs" flips the pending-request workflow
      // forward — but never downgrades a business an admin already
      // settled as 'verified' (same "never override a manual/settled
      // decision" convention as Phase 1.2's auto-approve job), and
      // 'pending' stays 'pending' rather than being re-inserted into a
      // queue it's already in.
      if (business.verificationStatus === 'unverified' || business.verificationStatus === 'rejected') {
        await ctx.db.update(businesses).set({ verificationStatus: 'pending', updatedAt: new Date() }).where(eq(businesses.id, input.businessId));
      }

      await recomputeVerificationLevel(ctx.db, input.businessId);

      return inserted;
    }),

  // Business Directory Phase 8.2 task 2 — "business.setSupplierTypes
  // (owner selects types)." Implemented as `businesses.setSupplierTypes`
  // — the real router namespace, same brief/router-name reconciliation
  // as Phase 1.2's `businesses.respondToReview` for a brief that said
  // `business.respondToReview`. Owner-only, same ownership-check pattern
  // as `getLicenses`/`uploadLicense` above. Always replaces the full set
  // (not additive/incremental) — a business that unchecks "Retailer"
  // after previously saving "Distributor + Retailer" should actually
  // drop it, not need a separate remove call. Deduped server-side and
  // capped at the 7 known values; at least one type is required (an
  // owner wanting to clear their classification entirely isn't a real
  // use case this brief asks for, and an always-empty state would just
  // be indistinguishable from "hasn't set this yet").
  setSupplierTypes: protectedProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        types: z.array(z.enum(SUPPLIER_TYPE_VALUES)).min(1).max(SUPPLIER_TYPE_VALUES.length),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      const deduped = Array.from(new Set(input.types));

      const [updated] = await ctx.db
        .update(businesses)
        .set({ supplierTypes: deduped, updatedAt: new Date() })
        .where(eq(businesses.id, input.businessId))
        .returning({ id: businesses.id, supplierTypes: businesses.supplierTypes });

      return updated;
    }),

  // Business Directory Phase 8.2 task 2 — "business.getSuppliersByType
  // (public, filter by type)," implemented as
  // `businesses.getSuppliersByType` (same namespace reconciliation as
  // `setSupplierTypes` above). A thin public query using the same jsonb
  // `@>` containment pattern `list`'s own `topRatedOnly` filter already
  // established, kept as its own dedicated endpoint (rather than only
  // folding this into `list`, even though `list` above also gained an
  // optional `supplierTypes` filter for the directory browser's own
  // multi-select UI) since the brief names this procedure explicitly and
  // a caller wanting "every business of exactly one known type" (e.g. an
  // integration, or this phase's own verify script) shouldn't have to
  // reach for `list`'s fuller filter/search/service-price surface just
  // to ask a one-parameter question.
  getSuppliersByType: publicProcedure
    .input(
      z.object({
        type: z.enum(SUPPLIER_TYPE_VALUES),
        page: z.number().int().min(1).default(1),
      })
    )
    .query(async ({ ctx, input }) => {
      const where = and(
        eq(businesses.status, 'published'),
        sql`${businesses.supplierTypes} @> ${JSON.stringify([input.type])}::jsonb`
      );

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            id: businesses.id,
            name: businesses.name,
            logoUrl: businesses.logoUrl,
            logoAltText: businesses.logoAltText,
            category: businesses.category,
            area: businesses.area,
            isFeatured: businesses.isFeatured,
            reviewBadges: businesses.reviewBadges,
            verificationLevel: businesses.verificationLevel,
            supplierTypes: businesses.supplierTypes,
          })
          .from(businesses)
          .where(where)
          .orderBy(desc(businesses.isFeatured), asc(businesses.name))
          .limit(PAGE_SIZE)
          .offset((input.page - 1) * PAGE_SIZE),
        ctx.db.select({ total: count() }).from(businesses).where(where),
      ]);

      const total = totalRows[0]?.total ?? 0;
      return {
        items: rows,
        page: input.page,
        pageSize: PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      };
    }),

  // Business Directory Phase 10.1 task 2 -- "business.searchByLocation
  // (takes emirate + city, returns businesses with locations in that
  // area)," reconciled to `businesses.searchByLocation` (the real
  // router namespace, same fix every prior phase has made). A thin
  // dedicated public endpoint on top of the same `ilike`-against-
  // free-text filter `list` above just gained -- same "list already
  // has the same optional filter, but the brief names this procedure
  // explicitly" precedent as `getSuppliersByType` right above: a
  // caller wanting "every published business in Dubai" (an
  // integration, or this phase's own verify script) shouldn't have to
  // reach for `list`'s fuller search/service-price/supplier-type
  // surface just to ask a two-parameter location question. `city`
  // maps to the existing free-text `area` column -- there is no
  // separate city taxonomy anywhere on `businesses` (Phase 3.2's
  // "business_locations table" named in this brief does not exist in
  // this codebase's own history -- see BLOCKERS.md #156). `emirate`
  // is required here (unlike `list`'s own optional filter) since a
  // location search with no location isn't really a location search.
  searchByLocation: publicProcedure
    .input(
      z.object({
        emirate: z.enum(UAE_EMIRATE_VALUES),
        city: z.string().trim().max(120).optional(),
        page: z.number().int().min(1).default(1),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [eq(businesses.status, 'published'), ilike(businesses.emirate, input.emirate)];
      if (input.city) conditions.push(ilike(businesses.area, input.city));
      const where = and(...conditions);

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            id: businesses.id,
            name: businesses.name,
            logoUrl: businesses.logoUrl,
            logoAltText: businesses.logoAltText,
            category: businesses.category,
            area: businesses.area,
            emirate: businesses.emirate,
            isFeatured: businesses.isFeatured,
            reviewBadges: businesses.reviewBadges,
            verificationLevel: businesses.verificationLevel,
            supplierTypes: businesses.supplierTypes,
          })
          .from(businesses)
          .where(where)
          .orderBy(desc(businesses.isFeatured), asc(businesses.name))
          .limit(PAGE_SIZE)
          .offset((input.page - 1) * PAGE_SIZE),
        ctx.db.select({ total: count() }).from(businesses).where(where),
      ]);

      const total = totalRows[0]?.total ?? 0;
      return {
        items: rows,
        page: input.page,
        pageSize: PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      };
    }),

  // Business Directory Phase 10.1 task 3 -- dynamic city/area sub-filter
  // options for the selected emirate ("city-level sub-filters if
  // available"). `area` is free text and genuinely varies business to
  // business, so this is a real `SELECT DISTINCT` against live,
  // published data -- never a hardcoded list. The directory browser
  // only renders the sub-filter UI once this returns more than one
  // distinct value, hiding it otherwise (see
  // business-directory-browser.tsx). Public and read-only, same shape
  // as `getSuppliersByType` above.
  getAreasByEmirate: publicProcedure
    .input(z.object({ emirate: z.enum(UAE_EMIRATE_VALUES) }))
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db
        .selectDistinct({ area: businesses.area })
        .from(businesses)
        .where(and(eq(businesses.status, 'published'), ilike(businesses.emirate, input.emirate), isNotNull(businesses.area)));

      return rows
        .map((r) => r.area)
        .filter((a): a is string => !!a && a.trim().length > 0)
        .sort((a, b) => a.localeCompare(b));
    }),

  // SEO Phase 7.7 — "business.checkNAPConsistency," the single-business
  // sibling of the existing all-businesses `admin.getNapAudit` (SEO
  // Phase 4.1). Same real flag logic (`evaluateNap`, src/lib/
  // nap-validation.ts — factored out of admin.ts's own inline version
  // specifically so this doesn't duplicate it), scoped to the caller's
  // own business rather than admin-only, so an owner can see (and fix)
  // their own NAP issues from /business-settings without needing admin
  // access. Duplicate-name check is a real targeted query (not a
  // full-table scan the way the admin all-rows audit needs) —
  // sufficient for a single business, and avoids loading every
  // business row just to answer one owner's question.
  checkNAPConsistency: protectedProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({ id: businesses.id, ownerId: businesses.ownerId, name: businesses.name, phone: businesses.phone, address: businesses.address, area: businesses.area, emirate: businesses.emirate, napVerifiedAt: businesses.napVerifiedAt })
        .from(businesses)
        .where(eq(businesses.id, input.businessId))
        .limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (row.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      const normalized = normalizeBusinessName(row.name);
      const duplicates = await ctx.db
        .select({ id: businesses.id })
        .from(businesses)
        .where(and(sql`lower(trim(regexp_replace(${businesses.name}, '\s+', ' ', 'g'))) = ${normalized}`, ne(businesses.id, row.id)));

      const result = evaluateNap(row, duplicates.map((d) => d.id));
      return { ...row, ...result };
    }),

  // SEO Phase 7.7 task 3 — "business.generateGMBLink," backing the
  // public "View on Google Maps" button + QR (ContactCard). Single
  // source of truth for the resolution logic (owner's own real
  // `gmbUrl` preferred, real name+address search URL as fallback — see
  // `resolveGmbLink`, src/lib/citation-tracker.ts) so the client
  // component never re-derives it independently.
  generateGMBLink: publicProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({ name: businesses.name, address: businesses.address, area: businesses.area, emirate: businesses.emirate, gmbUrl: businesses.gmbUrl, status: businesses.status })
        .from(businesses)
        .where(eq(businesses.id, input.businessId))
        .limit(1);
      if (!row || row.status !== 'published') throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      return resolveGmbLink(row);
    }),

  // SEO Phase 7.7 task 6 — "business.getLocationPageData," backing the
  // new `/business-directory/emirates/[emirate]` landing pages. A
  // deliberately small aggregate query (total count + a real category
  // breakdown for the "Best {category} in {Emirate}" headline) rather
  // than duplicating the full `list` query above — the page's own
  // business grid still calls `businesses.list({ emirate })` directly
  // (already supports this filter, Business Directory Phase 10.1), so
  // this procedure only supplies what `list` doesn't: page-level stats.
  // `topCategory` is genuinely `null` (never guessed/defaulted) when
  // there are zero published businesses in that emirate yet — see this
  // phase's own BLOCKERS.md entry on the current near-empty production
  // data.
  getLocationPageData: publicProcedure
    .input(z.object({ emirate: z.enum(UAE_EMIRATE_VALUES) }))
    .query(async ({ ctx, input }) => {
      const where = and(eq(businesses.status, 'published'), ilike(businesses.emirate, input.emirate));
      const [totalRows, categoryRows] = await Promise.all([
        ctx.db.select({ total: count() }).from(businesses).where(where),
        ctx.db
          .select({ category: businesses.category, total: count() })
          .from(businesses)
          .where(where)
          .groupBy(businesses.category)
          .orderBy(desc(count())),
      ]);
      const totalCount = totalRows[0]?.total ?? 0;
      return {
        emirate: input.emirate,
        totalCount,
        categoryBreakdown: categoryRows.map((r) => ({ category: r.category, count: Number(r.total) })),
        topCategory: totalCount > 0 && categoryRows[0] ? categoryRows[0].category : null,
      };
    }),

  // Registration Phase 3.1 — self-service business creation. Nothing like
  // this existed before this phase: `businesses` was admin-curated only
  // (see this file's own header comment and BLOCKERS.md Phase 4) — every
  // real/placeholder row was added via the admin panel, and `ownerId` sat
  // unused. Task 3 names an actual "/business-register form," which can't
  // exist without some way for a member to create their own row first, so
  // this — plus getMyBusinesses below — is the minimal prerequisite this
  // phase needed to build to host the license-upload feature it actually
  // asked for. Kept lean (no logo/website/hours/etc. beyond what the
  // admin's own edit form already covers) rather than a full redesign.
  // Creates as `status: 'draft'` — same existing convention as every other
  // admin-moderated row in this table; publishing is still just an
  // adminUpdate field flip, no new moderation state invented. A member can
  // own more than one business (unlike the members table's one-row-per-
  // user pattern) — nothing about a real business directory implies "one
  // business per person," so this is a genuine INSERT every call, not an
  // upsert-by-owner.
  registerBusiness: protectedProcedure
    .input(
      z.object({
        name: z.string().trim().min(1).max(200),
        // Advanced Business Registration Form, round 2 — `category` is
        // now optional at the input-schema level: when the new
        // `categoryId` (below) is supplied, the required legacy value is
        // derived server-side via `resolveBusinessCategoryAndLegacy`
        // instead of trusting a client-computed one. A caller that
        // never adopts the new tree (e.g. an old cached client bundle,
        // or a future non-UI caller) can still pass `category` directly
        // exactly as before — fully backward compatible, not a breaking
        // change to this mutation's contract.
        category: z.enum(BUSINESS_CATEGORY_VALUES).optional(),
        // Advanced Business Registration Form, round 2 — the new
        // hierarchical `CategoryTreeSelect`'s own leaf selection (see
        // business-categories.ts's own header comment). Optional so a
        // caller can still pass the flat `category` alone; the mutation
        // below requires at least one of the two.
        categoryId: z.string().uuid().optional(),
        // Advanced Business Registration Form — Step 1's business-type
        // cards. Optional: this is genuinely new, so no pre-existing
        // registration flow depends on it being set.
        businessType: z.enum(BUSINESS_TYPE_VALUES).optional(),
        description: z.string().trim().max(4000).optional(),
        // PWA & Rich Text Phase 3 — the new RichTextEditor's raw
        // `editor.getHTML()` output. Optional and additive: an old
        // cached client still sending only `description` above works
        // completely unchanged. When present, this is authoritative —
        // sanitized server-side (never trusting the client's own
        // sanitization) and the resulting plain-text extraction
        // OVERWRITES `description` above, so search/JSON-LD always
        // reflect what's actually in `descriptionHtml`, never a stale
        // or spoofed plain-text value sent alongside it.
        descriptionHtml: z.string().max(20000).optional(),
        // SEO Phase 4.1 task 3 — NAP phone-format enforcement on this
        // genuinely NEW write only (see src/lib/nap-validation.ts for
        // the exact regex + reasoning). `.optional()` still passes
        // `undefined`/`''` through untouched — the refine only fires on
        // an actual non-empty value, so a registration with no phone at
        // all is unaffected.
        phone: z
          .string()
          .trim()
          .max(40)
          .optional()
          .refine((v) => !v || isValidNapPhone(v), {
            message: 'Enter phone as +971XXXXXXXXX — UAE country code, digits only, no dashes or spaces.',
          }),
        whatsapp: z.string().trim().max(40).optional(),
        // Business Registration Steps 3-4 — Step 3's "Secondary phone
        // (optional)." Already existed as an owner-editable column
        // (Business Directory Phase 11.2, via `updateMyBusiness`) but
        // had no way to be set at initial registration until now.
        alternatePhone: z.string().trim().max(40).optional(),
        email: z.string().trim().email().max(120).optional(),
        website: z.string().trim().max(200).optional(),
        // SEO Phase 4.1 task 3 — "address required fields" for a NEW
        // registration (deliberately NOT applied to updateMyBusiness's
        // patch-style edit of an existing business — same
        // don't-retroactively-touch-existing-writes carve-out as the
        // phone format above). Both `area` (locality) and `address`
        // (street address) are now required — `buildLocalBusinessSchema`
        // (src/lib/schema.ts) maps them onto schema.org
        // `PostalAddress.addressLocality`/`streetAddress` respectively,
        // so a complete NAP address needs both, not just one. This IS a
        // real behavior change for new registrations (previously both
        // were optional) — see BLOCKERS.md. The real
        // `business-register-form.tsx` UI is updated alongside this
        // schema change to actually collect `address` (it previously
        // only collected `area`, so requiring `address` here without
        // that UI change would have broken every new registration).
        area: z.string().trim().min(1, 'Area is required').max(120),
        address: z.string().trim().min(1, 'Street address is required').max(2000),
        // Registration Phase 7.2 — set only when the owner picked a real
        // Places suggestion for `area` (see PlacesAutocompleteInput);
        // absent for a plain-typed area, same "coordinates are a bonus,
        // not a requirement" posture as the rest of this feature's
        // graceful fallback.
        latitude: z.number().min(-90).max(90).optional(),
        longitude: z.number().min(-180).max(180).optional(),
        // Advanced Business Registration Form, round 2 — Step 2's
        // "license location != selected emirate" mismatch check needs a
        // real emirate selection to compare against; this column
        // already existed (default 'Abu Dhabi') but was never
        // owner-settable at registration time before this phase.
        // Optional — omitting it keeps the column's existing default.
        emirate: z.enum(UAE_EMIRATE_VALUES).optional(),
        // Registration Phase 8.4 task 2 — optional because it's only
        // actually required once `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` is set
        // (the client-side widget doesn't render at all otherwise, task
        // 3's "user to provision" posture); required whenever hCaptcha
        // *is* configured, enforced below rather than in the schema
        // itself since that check depends on server-side env state.
        captchaToken: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Registration Phase 8.4 task 1 — "reuse src/lib/rate-limit.ts,"
      // 3/hour/IP, same shape as the `/sign-up/email` limit in
      // src/lib/auth.ts. This procedure is already `protectedProcedure`
      // (a real session is required), but session creation itself is
      // free and unlimited, so an IP-keyed limit here still matters —
      // it's what actually stops a scripted signup+business-spam loop.
      const rateLimitKey = `business-register:${ctx.clientIp}`;
      const { allowed, retryAfterSeconds } = await checkRateLimit(rateLimitKey, 3, 60 * 60);
      if (!allowed) {
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: `Too many business registrations from this network. Try again in ${formatRetryAfter(retryAfterSeconds)}.`,
        });
      }

      if (isCaptchaConfigured()) {
        const captchaOk = await verifyCaptcha(input.captchaToken ?? '', ctx.clientIp);
        if (!captchaOk) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'CAPTCHA verification failed. Please try again.' });
        }
      }

      // Advanced Business Registration Form, round 2 — at least one of
      // the flat legacy category or the new tree leaf must be supplied;
      // when the tree leaf is present it wins (the new UI's own picker),
      // and the required legacy column is derived from it server-side
      // rather than trusted from the client.
      let legacyCategory = input.category;
      let categoryId: string | null = null;
      if (input.categoryId) {
        const resolved = await resolveBusinessCategoryAndLegacy(input.categoryId);
        legacyCategory = resolved.legacyCategory;
        categoryId = resolved.id;
      }
      if (!legacyCategory) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Pick a business category.' });
      }

      const { plain: descriptionPlain, html: descriptionHtml } = resolveRichTextFields(input.description, input.descriptionHtml, 4000);

      const [result] = await ctx.db.transaction(async (tx) => {
        await assertNewBusinessContact(tx, input);
        return tx
        .insert(businesses)
        .values({
          ownerId: ctx.userId,
          name: input.name,
          category: legacyCategory,
          categoryId,
          businessType: input.businessType ?? null,
          description: descriptionPlain,
          descriptionHtml,
          phone: input.phone ?? null,
          alternatePhone: input.alternatePhone ?? null,
          whatsapp: input.whatsapp ?? null,
          email: input.email ?? null,
          website: input.website ?? null,
          area: input.area,
          address: input.address,
          latitude: input.latitude ?? null,
          longitude: input.longitude ?? null,
          emirate: input.emirate ?? undefined,
          status: 'draft',
          // Registration Phase 4.2 — self-registering IS "submitting for
          // verification" per the brief's own verify checklist
          // ("auto-pending"); the column's own default stays
          // 'unverified' for rows that never went through this
          // self-service path (e.g. older admin-seeded businesses).
          verificationStatus: 'pending',
        })
        .returning();
      });
      // Profile Enhancement Phase 2.6 — "Business Owner".
      await awardBadgesForUser(ctx.db, ctx.userId);
      // Engagement Phase 5, re-prompted — task's own "Business listing
      // created" trigger.
      const [ownerMember] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (ownerMember) await checkBusinessListedAchievement(ctx.db, ownerMember.id);
      // Advanced Business Registration Form, round 2 — a successful
      // submission is the natural end of "resume registration later";
      // the draft (if any) is cleared so `getRegistrationDraft` doesn't
      // keep offering to resume a registration that already went
      // through. Best-effort — a delete failure here must never fail
      // the registration itself, which has already committed.
      try {
        await ctx.db.delete(businessRegistrationDrafts).where(eq(businessRegistrationDrafts.ownerId, ctx.userId));
      } catch (err) {
        console.error('[registerBusiness] failed to clear registration draft:', err);
      }
      void indexBusiness(result.id);
      return result;
    }),

  // Advanced Business Registration Form — Step 1's "AI suggests category
  // based on business name." Public: called while filling the pre-
  // account registration form the same way `search.parseNaturalLanguageQuery`
  // is public, and there's nothing per-caller-sensitive about classifying
  // a plain business name string.
  suggestCategory: publicProcedure.input(z.object({ name: z.string().trim().min(1).max(200) })).query(async ({ ctx, input }) => {
    await enforceAiRateLimit('business-category', ctx.clientIp ?? 'unknown');
    return suggestBusinessCategory(input.name);
  }),

  // Advanced Business Registration Form — Step 1's "37 available sub-
  // categories" / "most popular first" ask, reconciled against this
  // schema's real shape: `businesses.category` is a flat 14-value enum
  // (see BUSINESS_CATEGORY_VALUES's own comment), not a tree with sub-
  // categories, so this returns real per-category counts across
  // published businesses for a "most popular first" ordering instead of
  // a fabricated sub-category count. Public — same "just a count,
  // nothing sensitive" posture as any other facet query in this app.
  getCategoryCounts: publicProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({ category: businesses.category, total: count() })
      .from(businesses)
      .where(eq(businesses.status, 'published'))
      .groupBy(businesses.category);
    const countByCategory = new Map(rows.map((r) => [r.category, Number(r.total)]));
    return BUSINESS_CATEGORY_VALUES.map((c) => ({ category: c, count: countByCategory.get(c) ?? 0 })).sort((a, b) => b.count - a.count);
  }),

  // Advanced Business Registration Form — Step 2's "real-time uniqueness
  // check... suggestions if taken." A debounced UX hint only, same
  // posture as auth.checkEmailAvailability's own comment (Better Auth's
  // own signUp already enforces the real email-uniqueness constraint
  // server-side) — `businesses.name` has NO unique constraint at all
  // (confirmed: two businesses can legitimately share a name today, and
  // this doesn't change that), so "already exists" here just means
  // "another published business already uses this exact name," not a
  // hard collision this mutation would ever reject. Suggestions append
  // a real UAE emirate name to the typed name, matching the task's own
  // worked example ("Try 'YourName Cafe Abu Dhabi'"), filtered down to
  // ones that don't themselves collide.
  //
  // Advanced Business Registration Form, round 2 — enhanced in place
  // (same procedure name/router, per this task's own "on the existing
  // business router" instruction — this repo's real router key is
  // `businesses`, not `business`; see BLOCKERS.md) to add the task's
  // own 3-tier UX ("green available / orange similar name exists / red
  // already registered"), additive on top of the original binary
  // `available` field so nothing that already reads it breaks. "Taken"
  // is still the same exact-after-normalization match as before;
  // "similar" is new — a small, bounded edit-distance check (see
  // string-similarity.ts's own comment on why a general fuzzy-matching
  // engine was deliberately NOT built here) over a candidate set
  // pre-filtered by a cheap `ilike` on the name's first significant
  // word, never a full-table scan.
  checkNameAvailability: publicProcedure.input(z.object({ name: z.string().trim().min(1).max(200) })).query(async ({ ctx, input }) => {
    const trimmed = input.name.trim();
    const exactMatches = await ctx.db
      .select({ name: businesses.name })
      .from(businesses)
      .where(and(ilike(businesses.name, trimmed), eq(businesses.status, 'published')));

    if (exactMatches.length > 0) {
      const takenLower = new Set(exactMatches.map((m) => m.name.toLowerCase()));
      const suggestions = UAE_EMIRATE_VALUES.map((emirate) => `${trimmed} ${emirate}`)
        .filter((candidate) => !takenLower.has(candidate.toLowerCase()))
        .slice(0, 2);
      return { available: false, status: 'taken' as const, suggestions };
    }

    const firstWord = trimmed.split(/\s+/)[0] ?? trimmed;
    const candidateRows = firstWord.length >= 2
      ? await ctx.db
          .select({ name: businesses.name })
          .from(businesses)
          .where(and(ilike(businesses.name, `%${firstWord}%`), eq(businesses.status, 'published')))
          .limit(50)
      : [];
    const similar = candidateRows.find((row) => isSimilarName(row.name, trimmed));
    if (similar) {
      return { available: true, status: 'similar' as const, suggestions: [] as string[], similarTo: similar.name };
    }

    return { available: true, status: 'available' as const, suggestions: [] as string[] };
  }),

  // Advanced Business Registration Form, round 2 — Step 1's new
  // `CategoryTreeSelect`. Public — same "just reference-taxonomy data,
  // nothing sensitive" posture as `categoriesRouter.getHierarchy`
  // (product_categories' own tree procedure), which this deliberately
  // mirrors rather than reusing directly: `business_categories` is a
  // genuinely separate table (see that table's own header comment), so
  // this is its own small tree-assembly query, not a shared helper
  // spanning two unrelated taxonomies.
  getCategoryTree: publicProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({ id: businessCategories.id, name: businessCategories.name, slug: businessCategories.slug, description: businessCategories.description, level: businessCategories.level, parentId: businessCategories.parentId })
      .from(businessCategories)
      .orderBy(asc(businessCategories.level), asc(businessCategories.name));

    type Node = { id: string; name: string; slug: string; description: string | null; level: number; children: Node[] };
    const nodeById = new Map<string, Node>();
    for (const row of rows) nodeById.set(row.id, { id: row.id, name: row.name, slug: row.slug, description: row.description, level: row.level, children: [] });
    const roots: Node[] = [];
    for (const row of rows) {
      const node = nodeById.get(row.id)!;
      if (row.parentId) {
        const parent = nodeById.get(row.parentId);
        if (parent) parent.children.push(node);
        else roots.push(node);
      } else {
        roots.push(node);
      }
    }
    return roots;
  }),

  // Advanced Business Registration Form, round 2 — `business.
  // suggestBusinessCategory(name)`. Deliberately a NEW procedure, not a
  // rename of the pre-existing `suggestCategory` above (which stays
  // untouched — it still backs the flat legacy category list wherever
  // that's still used) — this one classifies against the new
  // hierarchical tree and returns a leaf id the new `CategoryTreeSelect`
  // can actually select. Public, same posture as `suggestCategory`.
  suggestBusinessCategory: publicProcedure.input(z.object({ name: z.string().trim().min(1).max(200) })).query(async ({ ctx, input }) => {
    await enforceAiRateLimit('business-category-tree', ctx.clientIp ?? 'unknown');
    const rows = await ctx.db.select({ id: businessCategories.id, name: businessCategories.name, parentId: businessCategories.parentId }).from(businessCategories);
    const byId = new Map(rows.map((r) => [r.id, r]));
    const hasChildren = new Set(rows.filter((r) => r.parentId).map((r) => r.parentId!));
    const leafRows = rows.filter((r) => !hasChildren.has(r.id));

    const buildPath = (id: string): string => {
      const names: string[] = [];
      let cursor = byId.get(id);
      while (cursor) {
        names.unshift(cursor.name);
        cursor = cursor.parentId ? byId.get(cursor.parentId) : undefined;
      }
      return names.join(' > ');
    };
    const leaves: CategoryLeaf[] = leafRows.map((r) => ({ id: r.id, path: buildPath(r.id) }));

    return suggestBusinessCategoryFromTree(input.name, leaves);
  }),

  // Advanced Business Registration Form, round 2 — Step 2's "Get AI
  // description" button, `business.generateBusinessDescription(category,
  // name)`. Public — classifying/generating from a plain business name
  // + category label is exactly as sensitive as `suggestCategory`
  // above (nothing per-caller here), and this is called before the
  // business (or even the account, in the pre-auth case) exists.
  generateBusinessDescription: publicProcedure
    .input(z.object({ category: z.string().trim().min(1).max(200), name: z.string().trim().min(1).max(200) }))
    .query(async ({ ctx, input }) => {
      await enforceAiRateLimit('business-description', ctx.clientIp ?? 'unknown');
      const description = await generateBusinessDescriptionAi(input.category, input.name);
      return { description };
    }),

  // Advanced Business Registration Form, round 2 — Step 2's "manual
  // license number entry (fallback)." Format-checks against the real
  // UAE 15-digit convention (see uae-license-number.ts). `valid` only
  // ever answers "is this validly formatted" — this app has no live DED/
  // municipality registry API to check a license number against (same
  // disclosed non-integration posture as Google Places/hCaptcha; see
  // BLOCKERS.md), so `expiry_date`/`business_name` are populated ONLY
  // when this app's own `licenses` table already has a matching row
  // (e.g. from an earlier OCR upload or another business's own
  // registration) — `matched` discloses which case actually happened
  // rather than letting a null expiry/name silently read as "checked,
  // nothing found" vs. "never actually checked against anything real."
  // `emirate` is accepted (task's own literal signature) but currently
  // unused beyond format validation — this app's own license records
  // have no per-emirate issuing-authority breakdown to cross-check
  // against, a disclosed limitation, not a silent no-op.
  validateLicenseNumber: publicProcedure
    .input(z.object({ number: z.string().trim().min(1).max(30), emirate: z.enum(UAE_EMIRATE_VALUES).optional() }))
    .query(async ({ ctx, input }) => {
      const formatValid = isValidUaeLicenseNumberFormat(input.number);
      if (!formatValid) {
        return { valid: false, matched: false, expiry_date: null as string | null, business_name: null as string | null, reason: 'UAE trade license numbers are 15 digits.' };
      }

      const normalized = normalizeLicenseNumber(input.number);
      const [match] = await ctx.db
        .select({ expiryDate: licenses.expiryDate, businessName: businesses.name })
        .from(licenses)
        .innerJoin(businesses, eq(licenses.businessId, businesses.id))
        .where(eq(licenses.licenseNumber, normalized))
        .limit(1);

      return {
        valid: true,
        matched: !!match,
        expiry_date: match?.expiryDate ? match.expiryDate.toISOString().slice(0, 10) : null,
        business_name: match?.businessName ?? null,
        reason: null as string | null,
      };
    }),

  // Advanced Business Registration Form, round 2 — task's own
  // "auto-save every 30s to... the database (so a signed-in user can
  // resume registration later)." One draft per signed-in user (see
  // business-categories.ts's own comment on `businessRegistrationDrafts`
  // for why this is a single upserted jsonb blob rather than a column
  // per field).
  saveRegistrationDraft: protectedProcedure
    .input(z.object({ formData: z.record(z.string(), z.unknown()) }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .insert(businessRegistrationDrafts)
        .values({ ownerId: ctx.userId, formData: input.formData, updatedAt: new Date() })
        .onConflictDoUpdate({ target: businessRegistrationDrafts.ownerId, set: { formData: input.formData, updatedAt: new Date() } });
      return { savedAt: new Date().toISOString() };
    }),

  getRegistrationDraft: protectedProcedure.query(async ({ ctx }) => {
    const [row] = await ctx.db.select().from(businessRegistrationDrafts).where(eq(businessRegistrationDrafts.ownerId, ctx.userId)).limit(1);
    return row ?? null;
  }),

  clearRegistrationDraft: protectedProcedure.mutation(async ({ ctx }) => {
    await ctx.db.delete(businessRegistrationDrafts).where(eq(businessRegistrationDrafts.ownerId, ctx.userId));
    return { success: true };
  }),

  getMyBusinesses: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db.select().from(businesses).where(eq(businesses.ownerId, ctx.userId)).orderBy(desc(businesses.createdAt));
  }),

  // Lets the license form's "business name" OCR field (task 3's own
  // "editable" ask) actually mean something end-to-end, not just sit in
  // local UI state with nowhere to go — same ownership-scoped-patch
  // pattern as members' updateOwnProfile, restricted to `ownerId`
  // matching the caller rather than a global adminProcedure edit.
  updateMyBusiness: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        name: z.string().trim().min(1).max(200).optional(),
        category: z.enum(BUSINESS_CATEGORY_VALUES).optional(),
        description: z.string().trim().max(4000).optional(),
        // PWA & Rich Text Phase 3 — same optional/additive/authoritative-
        // when-present contract as registerBusiness's own field above.
        descriptionHtml: z.string().max(20000).optional(),
        // SEO Phase 4.1 task 3 — same NAP phone-format enforcement as
        // registerBusiness, applied ONLY when the owner is actually
        // setting/changing `phone` in this call (the `undefined` case,
        // this mutation's own established "leave unchanged" convention,
        // is completely unaffected). An owner editing some unrelated
        // field (e.g. `website`) while their phone predates this format
        // is never blocked — `phone` being absent from a given call
        // never re-validates whatever is already stored. See
        // BLOCKERS.md.
        phone: z
          .string()
          .trim()
          .max(40)
          .optional()
          .refine((v) => !v || isValidNapPhone(v), {
            message: 'Enter phone as +971XXXXXXXXX — UAE country code, digits only, no dashes or spaces.',
          }),
        // Business Directory Phase 11.2 -- owner-editable inputs for
        // the 4 new contact columns, same optional-patch shape as
        // every other field here (undefined = leave unchanged).
        // Reused this existing general-purpose patch mutation rather
        // than a dedicated one -- task 2 only names a getter
        // (`getContactInfo`), and `updateMyBusiness` already owns
        // every other contact field (phone/whatsapp/email/website/
        // address), so the 4 new ones belong here too, not in a
        // second mutation that would split one logical "contact info"
        // edit into two round trips.
        alternatePhone: z.string().trim().max(40).optional(),
        whatsapp: z.string().trim().max(40).optional(),
        email: z.string().trim().email().max(120).optional(),
        alternateEmail: z.string().trim().email().max(120).optional(),
        wechatId: z.string().trim().max(100).optional(),
        website: z.string().trim().max(200).optional(),
        // SEO Phase 7.7 — the new plain, manual Google Maps/Business
        // Profile link (distinct from the OAuth `business_google_profile`
        // sync — see businesses.ts's own `gmbUrl` column comment).
        // Validated to actually look like a real Google Maps/Business
        // Profile URL (google.com/maps, a goo.gl/maps or
        // maps.app.goo.gl short link, or a g.page short link — all real
        // Google-issued domains for this), not any arbitrary link. Empty
        // string clears it (an owner removing a previously-set link),
        // same "explicit empty clears, undefined leaves unchanged"
        // convention `bio`-style optional text fields elsewhere in this
        // app already use.
        gmbUrl: z
          .string()
          .trim()
          .max(500)
          .optional()
          .refine((v) => !v || v === '' || /^https:\/\/(www\.)?(google\.[a-z.]+\/maps|goo\.gl\/maps|maps\.app\.goo\.gl|g\.page)\//i.test(v), {
            message: 'Enter a real Google Maps link, e.g. https://maps.app.goo.gl/... or https://www.google.com/maps/place/...',
          }),
        area: z.string().trim().max(120).optional(),
        address: z.string().trim().max(2000).optional(),
        postalAddress: z.string().trim().max(500).optional(),
        // Registration Phase 4.3 — added specifically so the
        // business_hours compliance check is actually satisfiable by an
        // owner; without this field here, `businesses.businessHours`
        // (set on the schema, read by admin.runComplianceAudit) had no
        // mutation that could ever write it. Caught during this phase's
        // own live verification, not left as a silent gap. See BLOCKERS.md.
        businessHours: z.string().trim().max(500).optional(),
        // Business Directory Phase 8.3 -- owner-editable credential
        // inputs, same optional-patch shape as every other field here
        // (undefined = leave unchanged; there's no separate "clear this
        // field" affordance anywhere on this mutation, matching the
        // existing convention for phone/website/area etc.). Bounded to
        // a sane real-world range: no business on this directory was
        // founded before 1900, and the upper bound is the current year
        // (a future foundedYear would make yearsInBusiness negative).
        foundedYear: z.number().int().min(1900).max(new Date().getFullYear()).optional(),
        employeeCount: z.number().int().min(0).max(1000000).optional(),
        // Advanced Business Directory Listing Page -- owner-editable
        // amenities checklist + structured hours, same optional-patch
        // shape as every field above (undefined = leave unchanged; an
        // owner explicitly clearing all amenities sends `[]`, not
        // undefined).
        amenities: z.array(z.enum(AMENITY_VALUES)).max(AMENITY_VALUES.length).optional(),
        structuredHours: structuredHoursSchema.optional(),
        // Business Registration Steps 3-4 — holiday-hours overrides,
        // same optional-patch shape as every field here (undefined =
        // leave unchanged; an owner clearing all holidays sends `[]`).
        holidayHours: holidayHoursSchema.optional(),
        // Business Registration Steps 3-4 — "Postal code (optional)"
        // reuses the existing `postalAddress` column (Business Directory
        // Phase 11.2) rather than a new dedicated column — that field
        // already exists specifically for "a UAE business's mailing/PO
        // Box address," which is exactly what a postal code is a part
        // of; a second, narrower column would just duplicate it.
        //
        // Business Registration Steps 5-7 — Step 6's "Services/Products
        // Offered" tags (full replace, same as `amenities` above; an
        // owner clearing every tag sends `[]`, not undefined), price
        // tier radio, and service-area coverage (named areas and/or a
        // custom radius — see `businesses.ts`'s own comment on why
        // both are kept).
        specializationTags: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
        priceTier: z.enum(PRICE_TIER_VALUES).optional(),
        serviceAreas: z.array(z.string().trim().min(1).max(120)).max(30).optional(),
        serviceRadiusKm: z.number().int().min(1).max(500).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, description, descriptionHtml, ...patch } = input;

      // PWA & Rich Text Phase 3 — this is a partial-PATCH mutation
      // (`undefined` = "leave unchanged," the same convention every
      // other field here follows), so `description`/`descriptionHtml`
      // need to be handled outside the plain `...patch` spread: only
      // touch `descriptionHtml` when it was actually sent (never wipe
      // out a previously-saved rich description just because an old
      // client sent a plain-only edit), and when it IS sent, it's
      // authoritative — `description` gets re-derived from it, not
      // trusted from whatever plain value came alongside it.
      const richTextPatch: { description?: string | null; descriptionHtml?: string | null } = {};
      if (descriptionHtml !== undefined) {
        const resolved = resolveRichTextFields(description, descriptionHtml, 4000);
        richTextPatch.description = resolved.plain;
        richTextPatch.descriptionHtml = resolved.html;
      } else if (description !== undefined) {
        richTextPatch.description = description || null;
      }

      // Only a changed number or email is checked, so older repeats never block an ordinary edit.
      const [current] = await ctx.db.select().from(businesses).where(and(eq(businesses.id, id), eq(businesses.ownerId, ctx.userId))).limit(1);
      if (current) {
        const changed = (next: string | undefined, old: string | null) => (next !== undefined && lastNine(next) !== lastNine(old ?? '') ? next : null);
        const email = patch.email !== undefined && patch.email.toLowerCase() !== (current.email ?? '').toLowerCase() ? patch.email : null;
        const contact = { phone: changed(patch.phone, current.phone), alternatePhone: changed(patch.alternatePhone, current.alternatePhone), whatsapp: changed(patch.whatsapp, current.whatsapp), email };
        await ctx.db.transaction((tx) => assertNewBusinessContact(tx, contact, id));
      }

      const [updated] = await ctx.db
        .update(businesses)
        .set({ ...patch, ...richTextPatch, updatedAt: new Date() })
        .where(and(eq(businesses.id, id), eq(businesses.ownerId, ctx.userId)))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });

      // SEO Phase 4.2 task 3 -- "on a real business-profile-update
      // mutation, if that business has a syncStatus:'connected' row,
      // enqueue a real BullMQ job." Fire-and-forget: a queue outage
      // here must never fail the profile update itself (same posture
      // as every other "notify on write" side effect in this router,
      // e.g. submitReview's enqueueAutoApprove) -- caught and logged,
      // not rethrown. Every real business row right now has no
      // business_google_profile row at all (nothing has ever connected
      // -- see BLOCKERS.md), so this lookup is a no-op in every real
      // environment; it's the trigger *logic* that's genuinely tested,
      // via a synthetic 'connected' row inserted for verification only.
      const [gmbProfile] = await ctx.db
        .select({ syncStatus: businessGoogleProfile.syncStatus })
        .from(businessGoogleProfile)
        .where(eq(businessGoogleProfile.businessId, id))
        .limit(1);
      if (gmbProfile?.syncStatus === 'connected') {
        await enqueueGmbSync(id).catch((err) => console.error('[businesses.updateMyBusiness] failed to enqueue gmb sync:', err));
      }

      void indexBusiness(updated.id);
      return updated;
    }),

  // SEO Phase 5.2 task 3 — "/business-register requires alt text on logo
  // upload." No self-service logo upload existed anywhere before this
  // phase (`logoUrl` was admin-only, set via `adminUpdate` pasting a raw
  // URL — confirmed by grep before writing this); this is the real,
  // necessary prerequisite the task's own wording presupposes, same
  // "build the minimal missing piece" precedent as Registration Phase 3.1.
  // Reuses `uploadBusinessContentImage` (already shared by case studies/
  // products/certifications) rather than `profile.ts`'s member-or-business
  // cover-image pattern — logo has no member-side equivalent, so the
  // member/business `target` union there would be pure unused surface
  // area here.
  addPhoto: protectedProcedure.input(z.object({ businessId: z.string().uuid(), file: businessImageInputSchema })).mutation(async ({ ctx, input }) => {
    const [business] = await ctx.db.select({ ownerId: businesses.ownerId, gallery: businesses.gallery }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
    if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
    if (business.ownerId !== ctx.userId && ctx.session.user.role !== 'admin') throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });
    if ((business.gallery?.length ?? 0) >= MAX_GALLERY_PHOTOS) throw new TRPCError({ code: 'BAD_REQUEST', message: `A business can have up to ${MAX_GALLERY_PHOTOS} photos.` });
    const url = await uploadBusinessContentImage(input.file, 'gallery');
    await ctx.db.update(businesses).set({ gallery: sql`coalesce(${businesses.gallery}, '[]'::jsonb) || ${JSON.stringify([url])}::jsonb`, updatedAt: new Date() }).where(eq(businesses.id, input.businessId));
    return { url };
  }),

  removePhoto: protectedProcedure.input(z.object({ businessId: z.string().uuid(), url: z.string().max(500) })).mutation(async ({ ctx, input }) => {
    const [business] = await ctx.db.select({ ownerId: businesses.ownerId, gallery: businesses.gallery }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
    if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
    if (business.ownerId !== ctx.userId && ctx.session.user.role !== 'admin') throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });
    if (!business.gallery?.includes(input.url)) throw new TRPCError({ code: 'NOT_FOUND', message: 'Photo not found' });
    await ctx.db.update(businesses).set({ gallery: business.gallery.filter((u) => u !== input.url), updatedAt: new Date() }).where(eq(businesses.id, input.businessId));
    await deleteStoredFile(input.url);
    return { removed: true };
  }),

  uploadLogo: protectedProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        logoAltText: z.string().trim().min(1, 'Add alt text for your logo.').max(300),
        file: businessImageInputSchema,
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db
        .select({ ownerId: businesses.ownerId, logoUrl: businesses.logoUrl })
        .from(businesses)
        .where(eq(businesses.id, input.businessId))
        .limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      const logoUrl = await uploadBusinessContentImage(input.file, 'logos');
      const [updated] = await ctx.db
        .update(businesses)
        .set({ logoUrl, logoAltText: input.logoAltText, updatedAt: new Date() })
        .where(eq(businesses.id, input.businessId))
        .returning();

      if (business.logoUrl) await deleteStoredFile(business.logoUrl);
      return updated;
    }),

  removeLogo: protectedProcedure.input(z.object({ businessId: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const [business] = await ctx.db
      .select({ ownerId: businesses.ownerId, logoUrl: businesses.logoUrl })
      .from(businesses)
      .where(eq(businesses.id, input.businessId))
      .limit(1);
    if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
    if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

    const [updated] = await ctx.db
      .update(businesses)
      .set({ logoUrl: null, logoAltText: null, updatedAt: new Date() })
      .where(eq(businesses.id, input.businessId))
      .returning();

    if (business.logoUrl) await deleteStoredFile(business.logoUrl);
    return updated;
  }),

  // Business Directory Phase 11.1 task 2 -- "business.updateAbout
  // (owner, all fields)," reconciled to `businesses.updateAbout` (the
  // real router namespace, same fix every prior phase's own literal
  // "business.X" brief wording has needed). Same single atomic
  // `id + ownerId` update as `updateMyBusiness` right above -- kept as
  // its own dedicated mutation (not folded into that one) matching
  // this router's own established precedent for a task-named procedure
  // (`setSupplierTypes`, `requestVerification`) even where the general
  // patch mutation could technically also do it. `companyValues`
  // always replaces the full array, never merges -- same "full
  // replace, not incremental" convention `setSupplierTypes` already
  // established for this table's other jsonb-array-of-strings column.
  // Length caps are generous ceilings, not the task's own "500-1000
  // chars" treated as a hard floor -- an owner filling in a shorter
  // first draft shouldn't be blocked from saving at all; the UI shows
  // the 500-1000 range as a hint, not a validation error (see
  // BLOCKERS.md).
  updateAbout: protectedProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        companyDescription: z.string().trim().max(2000).optional(),
        companyMission: z.string().trim().max(500).optional(),
        companyVision: z.string().trim().max(500).optional(),
        companyValues: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
        aboutHistory: z.string().trim().max(4000).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { businessId, ...patch } = input;
      const [updated] = await ctx.db
        .update(businesses)
        .set({ ...patch, updatedAt: new Date() })
        .where(and(eq(businesses.id, businessId), eq(businesses.ownerId, ctx.userId)))
        .returning({
          id: businesses.id,
          companyDescription: businesses.companyDescription,
          companyMission: businesses.companyMission,
          companyVision: businesses.companyVision,
          companyValues: businesses.companyValues,
          aboutHistory: businesses.aboutHistory,
        });

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      return updated;
    }),

  // Task 2's "business.getAbout (public)." A thin dedicated public
  // read, same "getById already returns this, but the brief names this
  // procedure explicitly" precedent as getVideo/getBulkOrderInfo/
  // getCredentialsSummary elsewhere in this router. Deliberately not
  // gated to status:'published' like getById -- an owner previewing
  // their still-draft business's About content before it goes live is
  // a real, legitimate use, same posture as getVerificationStatus.
  // The public `/business-directory/[id]` page itself doesn't call
  // this separately -- `getById`'s own full-row select already carries
  // these same columns, so reusing that avoids a redundant round trip;
  // this procedure exists as its own real, independently-useful
  // capability (e.g. a future owner-preview widget), same posture as
  // `getVerificationStatus` co-existing with `getById`.
  getAbout: publicProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({
          companyDescription: businesses.companyDescription,
          companyMission: businesses.companyMission,
          companyVision: businesses.companyVision,
          companyValues: businesses.companyValues,
          aboutHistory: businesses.aboutHistory,
        })
        .from(businesses)
        .where(eq(businesses.id, input.businessId))
        .limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      return row;
    }),

  // Business Directory Phase 11.2 task 2 -- "business.getContactInfo
  // (public, returns all contact fields)," reconciled to
  // `businesses.getContactInfo` (the real router namespace, same fix
  // every prior phase's own literal "business.X" brief wording has
  // needed). "Public" doesn't override this table's own standing
  // `contactInfoVisible` gate (see `toDetail`'s own comment above, and
  // Phase 4 task 6's original reasoning) -- a second procedure
  // shouldn't hand an anonymous caller phone/email contact details
  // `getById` itself wouldn't. `website`/`address`/`postalAddress`
  // stay ungated, same posture `toDetail` already established for
  // those fields. Deliberately not gated to `status: 'published'` like
  // `getById` -- an owner previewing their still-draft business's
  // contact card is a real, legitimate use, same posture as
  // `getVerificationStatus`/`getAbout`.
  getContactInfo: publicProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({
          phone: businesses.phone,
          alternatePhone: businesses.alternatePhone,
          whatsapp: businesses.whatsapp,
          email: businesses.email,
          alternateEmail: businesses.alternateEmail,
          wechatId: businesses.wechatId,
          website: businesses.website,
          address: businesses.address,
          postalAddress: businesses.postalAddress,
          area: businesses.area,
          emirate: businesses.emirate,
          latitude: businesses.latitude,
          longitude: businesses.longitude,
        })
        .from(businesses)
        // An unpublished listing shows its contact details to its owner only.
        .where(and(eq(businesses.id, input.businessId), ctx.userId ? or(eq(businesses.status, 'published'), eq(businesses.ownerId, ctx.userId)) : eq(businesses.status, 'published')))
        .limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });

      if (ctx.session?.user) return { ...row, contactInfoVisible: true as const };
      return {
        ...row,
        phone: null,
        alternatePhone: null,
        whatsapp: null,
        email: null,
        alternateEmail: null,
        wechatId: null,
        contactInfoVisible: false as const,
      };
    }),

  // Registration Phase 6.3 task 2 — the raw video bytes go through the
  // dedicated `POST /api/businesses/upload-video` route first (see that
  // file for why: a 50MB video wouldn't fit through tRPC's base64-in-JSON
  // pattern even with Nginx's just-raised 55M cap). This mutation only
  // ever receives the already-uploaded `videoUrl` string back and
  // persists it — same "upload endpoint is dumb, mutation does
  // authorization + persistence" split as that route's own comment.
  // Single atomic `id + ownerId` update, same pattern as updateMyBusiness
  // above — a mismatched owner and a nonexistent id both surface as one
  // NOT_FOUND, not a separate FORBIDDEN.
  uploadVideo: protectedProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        videoUrl: z.string().trim().min(1).max(2000),
        videoTitle: z.string().trim().max(200).optional(),
        videoDescription: z.string().trim().max(2000).optional(),
        // Optimization Phase 2 task 4 — optional: an older client build
        // or a browser where the client-side canvas capture failed
        // still saves the video without a poster rather than blocking
        // the whole upload over a thumbnail.
        videoThumbnailUrl: z.string().trim().min(1).max(2000).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db
        .select({ videoUrl: businesses.videoUrl, videoThumbnailUrl: businesses.videoThumbnailUrl })
        .from(businesses)
        .where(eq(businesses.id, input.businessId))
        .limit(1);

      await assertMyUpload(ctx.userId, input.videoUrl, existing?.videoUrl);
      await assertMyUpload(ctx.userId, input.videoThumbnailUrl, existing?.videoThumbnailUrl);

      const [updated] = await ctx.db
        .update(businesses)
        .set({
          videoUrl: input.videoUrl,
          videoTitle: input.videoTitle ?? null,
          videoDescription: input.videoDescription ?? null,
          videoThumbnailUrl: input.videoThumbnailUrl ?? null,
          updatedAt: new Date(),
        })
        .where(and(eq(businesses.id, input.businessId), eq(businesses.ownerId, ctx.userId)))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      // Only reachable once `updated` is truthy, which proves `existing`
      // (read a moment earlier, same businessId) really was this caller's
      // own row — safe to delete.
      if (existing?.videoUrl && existing.videoUrl !== input.videoUrl) await deleteStoredFile(existing.videoUrl, 'businesses/videos/');
      if (existing?.videoThumbnailUrl && existing.videoThumbnailUrl !== input.videoThumbnailUrl) await deleteStoredFile(existing.videoThumbnailUrl, 'businesses/videos/');
      return updated;
    }),

  removeVideo: protectedProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db
        .select({ videoUrl: businesses.videoUrl, videoThumbnailUrl: businesses.videoThumbnailUrl })
        .from(businesses)
        .where(eq(businesses.id, input.businessId))
        .limit(1);

      const [updated] = await ctx.db
        .update(businesses)
        .set({ videoUrl: null, videoTitle: null, videoDescription: null, videoThumbnailUrl: null, updatedAt: new Date() })
        .where(and(eq(businesses.id, input.businessId), eq(businesses.ownerId, ctx.userId)))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (existing?.videoUrl) await deleteStoredFile(existing.videoUrl, 'businesses/videos/');
      if (existing?.videoThumbnailUrl) await deleteStoredFile(existing.videoThumbnailUrl, 'businesses/videos/');
      return updated;
    }),

  // Public — not ownership-restricted, since a business's video is a
  // public directory-page display, same visibility tier as the rest of
  // `getById`. Exists as its own lean query (not just "use getById")
  // because /business-settings/media (task 3) wants just these 3 fields
  // per owned business without pulling the whole row.
  getVideo: publicProcedure.input(z.object({ businessId: z.string().uuid() })).query(async ({ ctx, input }) => {
    const [row] = await ctx.db
      .select({
        videoUrl: businesses.videoUrl,
        videoTitle: businesses.videoTitle,
        videoDescription: businesses.videoDescription,
        videoThumbnailUrl: businesses.videoThumbnailUrl,
      })
      .from(businesses)
      .where(eq(businesses.id, input.businessId))
      .limit(1);
    if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
    return row;
  }),

  // Owner-scoped (not adminProcedure) — a member reviewing their own
  // license drafts, distinct from the admin's own adminGetLicenses below
  // which isn't ownership-restricted.
  getLicenses: protectedProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      return ctx.db.select().from(licenses).where(eq(licenses.businessId, input.businessId)).orderBy(desc(licenses.createdAt));
    }),

  // Task 2's trade-license upload (JPEG/PNG/PDF, OCR extraction into
  // `ocrExtractedData`) used to be a tRPC mutation here
  // (`uploadLicense`, base64 in/out). Advanced Business Registration
  // Form's own "upload progress bar with percentage" needs real byte-
  // level progress events, which a fetch-based tRPC call can't provide
  // — moved to a dedicated raw `multipart/form-data` route,
  // `src/app/api/businesses/upload-license/route.ts`, same "raw route
  // for a real progress bar" pattern `business-video-upload.tsx`'s own
  // XHR upload already established for video. That route owns the
  // ownership check/OCR/`businessDocuments` insert that used to live
  // here; nothing else called this mutation (confirmed via grep), so it
  // was removed rather than kept as a second, now-dead upload path.

  // Commits the (possibly hand-corrected) OCR fields to `licenses`.
  // Updates the business's existing unverified draft in place rather than
  // inserting a new row every time a member tweaks a field — an admin's
  // already-verified historical license rows are never touched by this
  // (only the current unverified draft, if any, is eligible to be
  // updated). The DB's own unique constraint on licenseNumber (not just
  // this check) backstops the "no two businesses share a license number"
  // rule against a race — same "backstop, don't just pre-check" pattern
  // as every other unique-constrained table in this codebase.
  saveLicenseDetails: protectedProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        licenseNumber: z.string().trim().min(1).max(100),
        issuer: z.string().trim().max(200).optional(),
        expiryDate: z.string().trim().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      const patch = {
        licenseNumber: input.licenseNumber,
        issuer: input.issuer ?? null,
        expiryDate: input.expiryDate ? new Date(input.expiryDate) : null,
      };

      const [existingDraft] = await ctx.db
        .select({ id: licenses.id })
        .from(licenses)
        .where(and(eq(licenses.businessId, input.businessId), eq(licenses.isVerified, false)))
        .orderBy(desc(licenses.createdAt))
        .limit(1);

      try {
        const [result] = existingDraft
          ? await ctx.db.update(licenses).set({ ...patch, updatedAt: new Date() }).where(eq(licenses.id, existingDraft.id)).returning()
          : await ctx.db.insert(licenses).values({ businessId: input.businessId, ...patch }).returning();
        return result;
      } catch (err) {
        if (getPgErrorCode(err) === UNIQUE_VIOLATION) {
          throw new TRPCError({ code: 'CONFLICT', message: 'That license number is already registered.' });
        }
        throw err;
      }
    }),

  // Business Registration Steps 3-4 — Step 4's unified document manager.
  // Owner-only, same ownership-check pattern as getLicenses right above.
  // Returns every `business_documents` row regardless of which route
  // inserted it (the old license-only `/api/businesses/upload-license`
  // or the new generalized `/api/businesses/upload-document`) so the
  // owner sees one consistent list either way.
  getDocuments: protectedProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      const rows = await ctx.db.select().from(businessDocuments).where(eq(businessDocuments.businessId, input.businessId)).orderBy(desc(businessDocuments.uploadDate));
      return rows.map((d) => ({ ...d, fileUrl: signedPrivateUrl(d.fileUrl, ctx.userId) ?? '' }));
    }),

  // Step 4's "I confirm this data is correct" checkbox. Owner-only;
  // deliberately does NOT touch `reviewStatus` — confirming the extracted
  // data is a separate act from an admin actually approving the document
  // (see admin.reviewBusinessDocument), same "owner confirms, admin
  // verifies" two-step this app already uses for `licenses.isVerified`.
  confirmDocumentData: protectedProcedure
    .input(z.object({ documentId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [doc] = await ctx.db
        .select({ businessId: businessDocuments.businessId })
        .from(businessDocuments)
        .where(eq(businessDocuments.id, input.documentId))
        .limit(1);
      if (!doc) throw new TRPCError({ code: 'NOT_FOUND', message: 'Document not found' });

      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, doc.businessId)).limit(1);
      if (business?.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      const [updated] = await ctx.db.update(businessDocuments).set({ ownerConfirmed: true }).where(eq(businessDocuments.id, input.documentId)).returning();
      return updated;
    }),

  // Step 3's "auto-formatting" phone input. Public — same "just a format
  // check, nothing sensitive" posture as `validateLicenseNumber`.
  validatePhoneFormat: publicProcedure.input(z.object({ phone: z.string().trim().min(1).max(40) })).query(({ input }) => {
    const formatted = formatUaePhone(input.phone);
    return { valid: isValidNapPhone(formatted), formatted };
  }),

  // Business Registration Steps 3-4 — "Multiple Locations... branches/
  // offices," CRUD over the new `business_locations` table (see that
  // table's own header comment for why the owner's existing
  // area/address/emirate fields stay the headquarters rather than moving
  // into this table). Owner-only throughout, same ownership-check
  // pattern as getLicenses/getDocuments above.
  getLocations: publicProcedure.input(z.object({ businessId: z.string().uuid() })).query(async ({ ctx, input }) => {
    const [business] = await ctx.db
      .select({ area: businesses.area, address: businesses.address, emirate: businesses.emirate, phone: businesses.phone, whatsapp: businesses.whatsapp, latitude: businesses.latitude, longitude: businesses.longitude })
      .from(businesses)
      .where(eq(businesses.id, input.businessId))
      .limit(1);
    if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });

    const branches = await ctx.db.select().from(businessLocations).where(eq(businessLocations.businessId, input.businessId)).orderBy(asc(businessLocations.createdAt));

    const headquarters = {
      id: null as string | null,
      isHeadquarters: true as const,
      label: 'Headquarters',
      emirate: business.emirate,
      area: business.area,
      address: business.address,
      phone: business.phone,
      whatsapp: business.whatsapp,
      latitude: business.latitude,
      longitude: business.longitude,
    };
    return [headquarters, ...branches.map((b) => ({ ...b, isHeadquarters: false as const }))];
  }),

  addLocation: protectedProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        label: z.string().trim().min(1).max(120),
        emirate: z.enum(UAE_EMIRATE_VALUES),
        area: z.string().trim().max(120).optional(),
        address: z.string().trim().min(1).max(2000),
        phone: z
          .string()
          .trim()
          .max(40)
          .optional()
          .refine((v) => !v || isValidNapPhone(v), { message: 'Enter phone as +971XXXXXXXXX.' }),
        whatsapp: z.string().trim().max(40).optional(),
        latitude: z.number().min(-90).max(90).optional(),
        longitude: z.number().min(-180).max(180).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { businessId, ...rest } = input;
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      const [created] = await ctx.db
        .insert(businessLocations)
        .values({ businessId, ...rest, area: rest.area ?? null, phone: rest.phone ?? null, whatsapp: rest.whatsapp ?? null, latitude: rest.latitude ?? null, longitude: rest.longitude ?? null })
        .returning();
      return created;
    }),

  updateLocation: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        label: z.string().trim().min(1).max(120).optional(),
        emirate: z.enum(UAE_EMIRATE_VALUES).optional(),
        area: z.string().trim().max(120).optional(),
        address: z.string().trim().min(1).max(2000).optional(),
        phone: z
          .string()
          .trim()
          .max(40)
          .optional()
          .refine((v) => !v || isValidNapPhone(v), { message: 'Enter phone as +971XXXXXXXXX.' }),
        whatsapp: z.string().trim().max(40).optional(),
        latitude: z.number().min(-90).max(90).optional(),
        longitude: z.number().min(-180).max(180).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...patch } = input;
      const [location] = await ctx.db.select({ businessId: businessLocations.businessId }).from(businessLocations).where(eq(businessLocations.id, id)).limit(1);
      if (!location) throw new TRPCError({ code: 'NOT_FOUND', message: 'Location not found' });

      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, location.businessId)).limit(1);
      if (business?.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      const [updated] = await ctx.db.update(businessLocations).set({ ...patch, updatedAt: new Date() }).where(eq(businessLocations.id, id)).returning();
      return updated;
    }),

  removeLocation: protectedProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const [location] = await ctx.db.select({ businessId: businessLocations.businessId }).from(businessLocations).where(eq(businessLocations.id, input.id)).limit(1);
    if (!location) throw new TRPCError({ code: 'NOT_FOUND', message: 'Location not found' });

    const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, location.businessId)).limit(1);
    if (business?.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

    await ctx.db.delete(businessLocations).where(eq(businessLocations.id, input.id));
    return { success: true };
  }),

  // ============================================================
  // Business Registration Steps 5-7 — Step 5 (Business Owner &
  // Authorized Person), most of Step 6 (Services & Specializations —
  // `specializationTags`/`priceTier`/`serviceAreas`/`serviceRadiusKm`
  // folded into `updateMyBusiness` above, `amenities` already lived
  // there since the Advanced Business Directory Listing Page phase,
  // `uploadCertificationImage` above), and Step 7 (Review & Legal
  // Agreement). Same non-wizard "new settings-card section" reframing
  // as Steps 3-4 (see BLOCKERS.md #236/#237) — every procedure below is
  // owner-only, scoped to a single business by `businessId`.
  // ============================================================

  // Step 5 — read of the business's own declared owner/authorized-
  // person record. Bank fields are never returned in decryptable form —
  // only the plaintext `*Last4` companions plus a `bankAccountNumberSet`/
  // `bankIbanSet` boolean, so a masked "•••• 1234" can render with no
  // decrypt round trip (see `business-owners.ts`'s own header comment).
  getOwnerInfo: protectedProcedure.input(z.object({ businessId: z.string().uuid() })).query(async ({ ctx, input }) => {
    const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
    if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
    if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

    const [row] = await ctx.db.select().from(businessOwners).where(eq(businessOwners.businessId, input.businessId)).limit(1);
    if (!row) return null;
    const { bankAccountNumberCiphertext, bankIbanCiphertext, ...rest } = row;
    return { ...rest, bankAccountNumberSet: !!bankAccountNumberCiphertext, bankIbanSet: !!bankIbanCiphertext };
  }),

  // Step 5 — "Full name / Nationality / Emirates ID / DOB / Designation
  // / Contact info / Bank details," one Save for the whole card, same
  // convention as `CredentialDetailsEditor`/`BulkOrderEditor`'s own
  // server-side counterparts. Upserts (one row per business — see
  // `business_owners.businessId`'s unique constraint) rather than
  // requiring a separate "create" call first. Sending an explicit empty
  // string for `bankAccountNumber`/`bankIban` clears it (and its
  // ciphertext); `undefined` leaves whatever's already stored
  // untouched, same optional-patch convention as `updateMyBusiness`.
  // Emirates ID/IBAN format validation only — no auto-formatting here
  // (the client normalizes via `formatEmiratesId` before sending, same
  // "server validates the exact shape it expects, client formats"
  // split as `registerBusiness`'s own `phone` field).
  upsertOwnerInfo: protectedProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        fullName: z.string().trim().max(200).optional(),
        nationality: z.string().trim().max(100).optional(),
        dateOfBirth: dateInputSchema.optional(),
        designation: z.enum(BUSINESS_OWNER_DESIGNATION_VALUES).optional(),
        contactPhone: z.string().trim().max(40).optional(),
        contactMobile: z.string().trim().max(40).optional(),
        contactEmail: z
          .string()
          .trim()
          .max(120)
          .optional()
          .refine((v) => !v || /.+@.+\..+/.test(v), { message: 'Enter a valid email.' }),
        bankName: z.string().trim().max(150).optional(),
        bankAccountNumber: z.string().trim().max(40).optional(),
        bankAccountHolderName: z.string().trim().max(200).optional(),
        bankIban: z
          .string()
          .trim()
          .max(50)
          .optional()
          .refine((v) => !v || isValidIban(v), { message: 'Enter a valid IBAN.' }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      const { businessId, bankAccountNumber, bankIban, dateOfBirth, ...rest } = input;
      const patch: Partial<typeof businessOwners.$inferInsert> = { ...rest };
      if (dateOfBirth !== undefined) patch.dateOfBirth = dateOfBirth ? new Date(dateOfBirth) : null;
      if (bankAccountNumber !== undefined) {
        patch.bankAccountNumberCiphertext = bankAccountNumber ? encryptVaultString(bankAccountNumber).ciphertext : null;
        patch.bankAccountNumberLast4 = bankAccountNumber ? bankAccountNumber.slice(-4) : null;
      }
      if (bankIban !== undefined) {
        patch.bankIbanCiphertext = bankIban ? encryptVaultString(bankIban).ciphertext : null;
        patch.bankIbanLast4 = bankIban ? bankIban.slice(-4) : null;
      }

      const [existing] = await ctx.db.select({ id: businessOwners.id }).from(businessOwners).where(eq(businessOwners.businessId, businessId)).limit(1);
      const [row] = existing
        ? await ctx.db.update(businessOwners).set({ ...patch, updatedAt: new Date() }).where(eq(businessOwners.id, existing.id)).returning()
        : await ctx.db.insert(businessOwners).values({ businessId, ...patch }).returning();

      const { bankAccountNumberCiphertext, bankIbanCiphertext, ...returned } = row;
      return { ...returned, bankAccountNumberSet: !!bankAccountNumberCiphertext, bankIbanSet: !!bankIbanCiphertext };
    }),

  // Step 5 — "Signature Upload... Option 1: Draw... Option 2: Upload."
  // Both options converge on one stored image + this one mutation — a
  // canvas-drawn PNG and an uploaded image file are indistinguishable
  // once base64-encoded, same `businessImageInputSchema`/
  // `uploadBusinessContentImage` reuse as `uploadLogo` (no new upload
  // route needed for something this small; `source` is display-only).
  saveSignature: protectedProcedure
    .input(z.object({ businessId: z.string().uuid(), source: z.enum(['drawn', 'uploaded']), file: businessImageInputSchema }))
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      const signatureUrl = await uploadBusinessContentImage(input.file, 'signatures');

      const [existing] = await ctx.db
        .select({ id: businessOwners.id, signatureUrl: businessOwners.signatureUrl })
        .from(businessOwners)
        .where(eq(businessOwners.businessId, input.businessId))
        .limit(1);
      const [row] = existing
        ? await ctx.db
            .update(businessOwners)
            .set({ signatureUrl, signatureSource: input.source, updatedAt: new Date() })
            .where(eq(businessOwners.id, existing.id))
            .returning()
        : await ctx.db.insert(businessOwners).values({ businessId: input.businessId, signatureUrl, signatureSource: input.source }).returning();

      if (existing?.signatureUrl) await deleteStoredFile(existing.signatureUrl);
      return row;
    }),

  removeSignature: protectedProcedure.input(z.object({ businessId: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
    if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
    if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

    const [existing] = await ctx.db
      .select({ id: businessOwners.id, signatureUrl: businessOwners.signatureUrl })
      .from(businessOwners)
      .where(eq(businessOwners.businessId, input.businessId))
      .limit(1);
    if (!existing) return { success: true };

    await ctx.db.update(businessOwners).set({ signatureUrl: null, signatureSource: null, updatedAt: new Date() }).where(eq(businessOwners.id, existing.id));
    if (existing.signatureUrl) await deleteStoredFile(existing.signatureUrl);
    return { success: true };
  }),

  // Step 7 — "Comprehensive Summary" accordion. One round trip
  // aggregating every section the review screen shows (business info,
  // location, owner, services/certifications/licenses, documents),
  // rather than the client firing 5+ separate queries itself — all read
  // in parallel here, with the ownership check run once up front.
  getRegistrationSummary: protectedProcedure.input(z.object({ businessId: z.string().uuid() })).query(async ({ ctx, input }) => {
    const [business] = await ctx.db.select().from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
    if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
    if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

    const [ownerRows, locationRows, documentRows, certificationRows, licenseRows] = await Promise.all([
      ctx.db.select().from(businessOwners).where(eq(businessOwners.businessId, input.businessId)).limit(1),
      ctx.db.select().from(businessLocations).where(eq(businessLocations.businessId, input.businessId)),
      ctx.db.select().from(businessDocuments).where(eq(businessDocuments.businessId, input.businessId)),
      ctx.db.select().from(certifications).where(eq(certifications.businessId, input.businessId)),
      ctx.db.select().from(licenses).where(eq(licenses.businessId, input.businessId)),
    ]);

    const ownerRow = ownerRows[0];
    const owner = ownerRow
      ? (() => {
          const { bankAccountNumberCiphertext, bankIbanCiphertext, ...rest } = ownerRow;
          return { ...rest, bankAccountNumberSet: !!bankAccountNumberCiphertext, bankIbanSet: !!bankIbanCiphertext };
        })()
      : null;

    return { business, owner, locations: locationRows, documents: documentRows, certifications: certificationRows, licenses: licenseRows };
  }),

  // Step 7 — "Complete Registration" submit. `accurateInfo`/
  // `termsOfService`/`privacyPolicy`/`documentVerification` are each a
  // `z.literal(true)` — a client that never rendered/checked one of
  // those 4 mandatory boxes can't silently satisfy this by omitting the
  // field, every key is required. `communicationConsent` ("I consent to
  // email & WhatsApp updates") is a genuine opt-in, not a submission
  // gate — declining marketing/update messages shouldn't block
  // completing registration; its real true/false is still recorded.
  // See BLOCKERS.md #237.
  acceptLegalAgreements: protectedProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        accurateInfo: z.literal(true),
        termsOfService: z.literal(true),
        privacyPolicy: z.literal(true),
        documentVerification: z.literal(true),
        communicationConsent: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      const now = new Date();
      const legalAgreements: LegalAgreements = {
        accurateInfo: input.accurateInfo,
        termsOfService: input.termsOfService,
        privacyPolicy: input.privacyPolicy,
        documentVerification: input.documentVerification,
        communicationConsent: input.communicationConsent,
        acceptedAt: now.toISOString(),
      };

      const [updated] = await ctx.db
        .update(businesses)
        .set({ legalAgreements, registrationCompletedAt: now, updatedAt: now })
        .where(eq(businesses.id, input.businessId))
        .returning();
      return updated;
    }),

  // Business Directory Phase 8.3 -- minimal certifications CRUD, the
  // unbriefed-but-necessary base table this phase's own task 1 needs a
  // real certification count from (see certifications.ts's own header
  // comment and BLOCKERS.md #151). Owner-only, same ownership-check
  // pattern as getLicenses/uploadLicense right above -- no OCR, no
  // moderation queue, no admin approval step.
  //
  // Business Directory Phase 8.4 -- extended, not replaced. `search`
  // (task 3's "search/filter by certification type (ISO, FDA, etc.)")
  // is a plain `ilike` on name/issuer, not a new taxonomy -- ISO/FDA
  // are naming conventions an owner types into `name`, not values of
  // `certificateCategory` (see BLOCKERS.md #152). `sortBy` backs the
  // grid's priority/expiry toggle server-side (rather than client-side
  // re-sorting an already-fetched array) so a `createCaller` script can
  // exercise and assert both orderings the same way the real UI does.
  // 'priority' sorts by `displayPriority` ascending (0 = shown first),
  // then `createdAt` as a stable tiebreak for equal-priority rows
  // (certifications added before this phase all default to 0).
  // 'expiry' sorts soonest-expiring first with `expiryDate IS NULL`
  // pushed to the end via a raw `CASE`, since Drizzle's query builder
  // has no cross-dialect-safe `nullsLast()` on a plain `.orderBy()` arg
  // list here -- no existing precedent for `nullsLast` anywhere else in
  // this codebase to follow instead.
  getCertifications: publicProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        search: z.string().trim().max(200).optional(),
        sortBy: z.enum(['priority', 'expiry']).optional().default('priority'),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [eq(certifications.businessId, input.businessId)];
      if (input.search) {
        conditions.push(
          or(ilike(certifications.name, `%${input.search}%`), ilike(certifications.issuer, `%${input.search}%`))!
        );
      }

      const orderBy =
        input.sortBy === 'expiry'
          ? [sql`${certifications.expiryDate} IS NULL`, asc(certifications.expiryDate), asc(certifications.displayPriority)]
          : [asc(certifications.displayPriority), asc(certifications.createdAt)];

      return ctx.db
        .select()
        .from(certifications)
        .where(and(...conditions))
        .orderBy(...orderBy);
    }),

  // `certificateCategory` defaults to 'other' server-side (mirrors the
  // column's own DB default) rather than relying on the client to
  // always send one. `displayPriority` isn't a client input at all --
  // a newly added certification is placed one past the business's
  // current max priority so it lands at the end of the priority order
  // by default (see certifications.ts's own comment); reordering it is
  // `reorderCertifications`'s job below, not this mutation's.
  addCertification: protectedProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        name: z.string().trim().min(1).max(200),
        issuer: z.string().trim().max(200).optional(),
        logoUrl: z.string().trim().max(2000).optional(),
        expiryDate: z.string().trim().optional(),
        certificateCategory: z.enum(CERTIFICATE_CATEGORY_VALUES).optional().default('other'),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      const [maxRow] = await ctx.db
        .select({ maxPriority: sql<number | null>`max(${certifications.displayPriority})` })
        .from(certifications)
        .where(eq(certifications.businessId, input.businessId));
      const nextPriority = maxRow?.maxPriority != null ? Number(maxRow.maxPriority) + 1 : 0;

      const [row] = await ctx.db
        .insert(certifications)
        .values({
          businessId: input.businessId,
          name: input.name,
          issuer: input.issuer ?? null,
          logoUrl: input.logoUrl ?? null,
          expiryDate: input.expiryDate ? new Date(input.expiryDate) : null,
          certificateCategory: input.certificateCategory,
          displayPriority: nextPriority,
        })
        .returning();
      return row;
    }),

  // Business Registration Steps 5-7 — Step 6's "Accreditations &
  // Certifications... upload certificate." `certifications.logoUrl`
  // already existed (Business Directory Phase 8.3, originally meant for
  // the issuing body's own logo) but had no real upload path —
  // `addCertification` above only ever accepted a raw URL string
  // typed/pasted in. This is the missing piece: same
  // `businessImageInputSchema`/`uploadBusinessContentImage` reuse as
  // `uploadLogo`, returning a URL the client then passes straight into
  // `addCertification`'s existing `logoUrl` input — no new column, no
  // new table, no rebuild of the certifications feature.
  uploadCertificationImage: protectedProcedure
    .input(z.object({ businessId: z.string().uuid(), file: businessImageInputSchema }))
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      const url = await uploadBusinessContentImage(input.file, 'certifications');
      return { url };
    }),

  // This table has no ownerId of its own, only a businessId -- ownership
  // is checked with a single join back to businesses rather than a
  // separate lookup, same one-query shape adminListCaseStudies below
  // uses to pull a business's name alongside its own child rows.
  deleteCertification: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({ businessId: certifications.businessId, ownerId: businesses.ownerId })
        .from(certifications)
        .innerJoin(businesses, eq(businesses.id, certifications.businessId))
        .where(eq(certifications.id, input.id))
        .limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Certification not found' });
      if (row.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      await ctx.db.delete(certifications).where(eq(certifications.id, input.id));
      return { id: input.id };
    }),

  // Business Directory Phase 8.4 task 2 -- "business.reorderCertifications
  // (owner can set display order)," reconciled to the real `businesses`
  // namespace (BLOCKERS.md #152, same reconciliation every prior phase
  // made). Requires the *full* set of a business's certification ids,
  // not a partial reorder -- `orderedIds` must contain exactly the same
  // ids as the business's existing rows (no more, no fewer, no
  // duplicates), so there's never an ambiguous "where do the omitted
  // ones go" case to resolve. `displayPriority` is set to each id's
  // index in the given array (0 = shown first, matching
  // getCertifications' own 'priority' sort direction and
  // certifications.ts's own comment). All updates run inside one
  // transaction, same pattern admin.ts's bulkImportMembers already
  // established, so a reorder is all-or-nothing.
  reorderCertifications: protectedProcedure
    .input(z.object({ businessId: z.string().uuid(), orderedIds: z.array(z.string().uuid()).min(1) }))
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      const existing = await ctx.db
        .select({ id: certifications.id })
        .from(certifications)
        .where(eq(certifications.businessId, input.businessId));
      const existingIds = new Set(existing.map((r) => r.id));
      const givenIds = new Set(input.orderedIds);
      const isExactMatch =
        givenIds.size === input.orderedIds.length &&
        existingIds.size === givenIds.size &&
        [...existingIds].every((id) => givenIds.has(id));
      if (!isExactMatch) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: "orderedIds must contain every certification id belonging to this business, with no duplicates or extras.",
        });
      }

      await ctx.db.transaction(async (tx) => {
        for (let i = 0; i < input.orderedIds.length; i++) {
          await tx.update(certifications).set({ displayPriority: i }).where(eq(certifications.id, input.orderedIds[i]));
        }
      });

      return { ok: true };
    }),

  // Admin-only — role==='admin' enforced by adminProcedure itself (Phase 7
  // task 7). Sees every status (draft + published), not just published.
  //
  // No separate approve/reject moderation queue: checked the legacy
  // Business.js model directly (not just this port) — its `status` enum is
  // exactly ['draft', 'published'], no pending/rejected state, despite the
  // model's own comment calling businesses "admin-curated (added/approved
  // via the admin panel)". So "approval" there just means flipping status
  // to published — adminUpdate exposes that as a normal field edit, no
  // dedicated approve/reject procedure invented (Phase 7 task 5,
  // BLOCKERS.md).
  // Publish / unpublish one or many businesses (including admin-imported drafts). Audit-logged by adminProcedure.
  adminSetPublished: adminProcedure
    .input(z.object({ ids: z.array(z.string().uuid()).min(1).max(200), published: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const updated = await ctx.db
        .update(businesses)
        .set({ status: input.published ? 'published' : 'draft', updatedAt: new Date() })
        .where(inArray(businesses.id, input.ids))
        .returning({ id: businesses.id });
      for (const row of updated) void indexBusiness(row.id);
      return { updated: updated.length };
    }),

  // The whole listing, published or not, so an admin can read it before approving.
  adminPreview: adminProcedure.input(z.object({ id: z.string().uuid() })).query(async ({ ctx, input }) => {
    const [business] = await ctx.db.select().from(businesses).where(eq(businesses.id, input.id)).limit(1);
    if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
    const [owner] = business.ownerId ? await ctx.db.select({ name: user.name, email: user.email }).from(user).where(eq(user.id, business.ownerId)).limit(1) : [];
    return { business, owner: owner ?? null };
  }),

  adminList: adminProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        search: z.string().trim().max(100).optional(),
        status: z.enum(['draft', 'published']).optional(),
        verification: z.enum(BUSINESS_VERIFICATION_STATUS_VALUES).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const textWhere = input.search
        ? or(ilike(businesses.name, `%${input.search}%`), ilike(businesses.area, `%${input.search}%`))
        : undefined;
      const where = and(
        textWhere,
        input.status ? eq(businesses.status, input.status) : undefined,
        input.verification ? eq(businesses.verificationStatus, input.verification) : undefined
      );

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select()
          .from(businesses)
          .where(where)
          .orderBy(desc(businesses.createdAt))
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(businesses).where(where),
      ]);

      // Registration Phase 3.1 task 4 — "shows license verification status
      // (pending/verified)" per row in the list itself, not just on
      // click-through. One batched query for the whole page rather than
      // one query per row (N+1). 'verified' if any of a business's
      // license rows is verified (an admin re-approving a renewed license
      // shouldn't make an already-good business look unverified again);
      // 'pending' if it has license rows but none verified yet; 'none' if
      // it's never had one uploaded.
      const businessIds = rows.map((r) => r.id);
      const licenseRows = businessIds.length
        ? await ctx.db.select({ businessId: licenses.businessId, isVerified: licenses.isVerified }).from(licenses).where(inArray(licenses.businessId, businessIds))
        : [];
      const licenseStatusByBusiness = new Map<string, 'none' | 'pending' | 'verified'>();
      for (const row of licenseRows) {
        const current = licenseStatusByBusiness.get(row.businessId);
        if (current === 'verified') continue;
        licenseStatusByBusiness.set(row.businessId, row.isVerified ? 'verified' : 'pending');
      }

      const total = totalRows[0]?.total ?? 0;
      return {
        items: rows.map((row) => ({ ...row, licenseStatus: licenseStatusByBusiness.get(row.id) ?? ('none' as const) })),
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
        name: z.string().trim().min(1).max(200).optional(),
        category: z.enum(BUSINESS_CATEGORY_VALUES).optional(),
        description: z.string().trim().max(4000).nullable().optional(),
        logoUrl: z.string().trim().max(2000).nullable().optional(),
        // SEO Phase 4.1 task 3 — same NAP phone-format enforcement as
        // registerBusiness/updateMyBusiness, applied only when `phone`
        // is actually present in this call. `null` (an admin explicitly
        // clearing the field) and `undefined` (leave unchanged) both
        // pass through untouched — only a real non-empty string is
        // checked against the format, so an admin editing some other
        // field on a business whose phone predates this format is never
        // blocked. See BLOCKERS.md.
        phone: z
          .string()
          .trim()
          .max(40)
          .nullable()
          .optional()
          .refine((v) => !v || isValidNapPhone(v), {
            message: 'Enter phone as +971XXXXXXXXX — UAE country code, digits only, no dashes or spaces.',
          }),
        whatsapp: z.string().trim().max(40).nullable().optional(),
        email: z.string().trim().email().nullable().optional(),
        website: z.string().trim().max(200).nullable().optional(),
        area: z.string().trim().max(120).nullable().optional(),
        address: z.string().trim().max(2000).nullable().optional(),
        emirate: z.string().trim().max(60).optional(),
        isFeatured: z.boolean().optional(),
        status: z.enum(businessStatusEnum.enumValues).optional(),
        businessHours: z.string().trim().max(500).nullable().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...patch } = input;
      const [updated] = await ctx.db
        .update(businesses)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(businesses.id, id))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      return updated;
    }),

  adminDelete: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(businesses)
        .where(eq(businesses.id, input.id))
        .returning({ id: businesses.id });

      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      void deleteBusinessFromIndex(input.id);
      return deleted;
    }),

  // Task 4's "extracted data review" — the raw upload(s) plus whatever
  // OCR read off them, for an admin to compare against what the owner
  // ultimately confirmed via saveLicenseDetails/adminGetLicenses below.
  adminGetDocuments: adminProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.select().from(businessDocuments).where(eq(businessDocuments.businessId, input.businessId)).orderBy(desc(businessDocuments.uploadDate));
    }),

  // Not ownership-restricted like the member-facing getLicenses above —
  // an admin reviews any business's licenses regardless of who owns it.
  adminGetLicenses: adminProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.select().from(licenses).where(eq(licenses.businessId, input.businessId)).orderBy(desc(licenses.createdAt));
    }),

  // Task 4's "approve/reject workflow" — same reasoning as this file's
  // own adminList comment above: `is_verified` is the only status field
  // task 1 defined for `licenses` (no separate pending/rejected enum), so
  // approve/reject is just this one boolean flip, not a new state machine.
  // Registration Phase 4.1 — also grants/revokes the `license`
  // verification badge as a side effect of this same approve/reject
  // action (setBusinessBadge, shared with admin.verifyBadge), so an
  // admin approving a license here doesn't have to remember a separate
  // "now grant the badge" step. See BLOCKERS.md.
  adminVerifyLicense: adminProcedure
    .input(z.object({ licenseId: z.string().uuid(), isVerified: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const [result] = await ctx.db
        .update(licenses)
        .set({ isVerified: input.isVerified, updatedAt: new Date() })
        .where(eq(licenses.id, input.licenseId))
        .returning();

      if (!result) throw new TRPCError({ code: 'NOT_FOUND', message: 'License not found' });
      await setBusinessBadge(ctx.db, result.businessId, 'license', input.isVerified, result.expiryDate);
      // Business Directory Phase 8.1 — a license approval/revocation can
      // move a business between basic and advanced tier, so the tier is
      // recomputed as the very next step after the badge that drives it
      // changes, same "recompute right after the fact changes" posture
      // as everywhere else this helper is called from.
      await recomputeVerificationLevel(ctx.db, result.businessId);
      return result;
    }),

  // Business Directory Phase 1.2 — unbriefed but necessary: the task's
  // own migration/moderation procedures presuppose reviews already exist
  // to moderate, but no submission path was named. Runs spam detection
  // synchronously at submission time (task 2), same "compute once at
  // write time" choice as Classifieds Phase 8.2's seller_performance —
  // this app has no cron/scheduling sweep to run it later. A business
  // owner reviewing their own business is rejected outright (not part of
  // the brief, but an obvious integrity gap otherwise).
  submitReview: protectedProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        rating: z.number().int().min(1).max(5),
        reviewText: z.string().trim().max(2000).optional(),
        // PWA & Rich Text Phase 3 — same optional/additive/authoritative-
        // when-present contract as businesses.description above.
        reviewTextHtml: z.string().max(20000).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Per-user review spam control (REGISTRATION-AUDIT FIX-PLAN 5): 10/hour.
      // Checked before any lookup so a scripted loop burns the budget fast.
      const reviewRateLimit = await checkRateLimit(`business-review:user:${ctx.userId}`, REVIEW_SUBMIT_LIMIT, REVIEW_SUBMIT_WINDOW_SECONDS);
      if (!reviewRateLimit.allowed) {
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: `You've submitted too many reviews recently. Please try again in about ${formatRetryAfter(reviewRateLimit.retryAfterSeconds)}.`,
        });
      }

      const [business] = await ctx.db.select({ ownerId: businesses.ownerId, name: businesses.name }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId === ctx.userId) {
        throw new TRPCError({ code: 'FORBIDDEN', message: "You can't review your own business" });
      }

      const [reviewerUser] = await ctx.db.select({ createdAt: user.createdAt, name: user.name }).from(user).where(eq(user.id, ctx.userId)).limit(1);
      if (!reviewerUser) throw new TRPCError({ code: 'NOT_FOUND', message: 'Account not found' });

      // FEATURE: Enhanced Review System — resolved early so both the
      // verified-booking check below and the achievement check further
      // down reuse the same row instead of two separate lookups.
      const [reviewerMember] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);

      // PWA & Rich Text Phase 3 — resolved BEFORE risk scoring, so
      // `computeReviewRiskScore`'s own spam heuristics (link/keyword
      // detection etc.) run against the real plain-text content the
      // review will actually store, not raw unsanitized HTML markup
      // that could skew its detection.
      const { plain: reviewTextPlain, html: reviewTextHtml } = resolveRichTextFields(input.reviewText, input.reviewTextHtml, 2000);

      const { score, reasons } = await computeReviewRiskScore(ctx.db, {
        reviewerId: ctx.userId,
        reviewText: reviewTextPlain ?? undefined,
        reviewerCreatedAt: reviewerUser.createdAt,
      });

      // Task 5's own two named thresholds — >60 is flagged immediately;
      // a mid-range score (30-60) has no named auto-transition, so it
      // stays 'pending' for manual triage same as any other unflagged
      // submission. See BLOCKERS.md.
      const moderationStatus = score > HIGH_RISK_THRESHOLD ? ('flagged' as const) : ('pending' as const);
      const flaggedReason = moderationStatus === 'flagged' ? pickFlaggedReason(reasons) : null;

      // FEATURE: Enhanced Review System — a real, server-computed signal
      // (a completed service_bookings row between this reviewer and this
      // business), never client-submitted like the literal brief's own
      // self-reported boolean.
      let isVerifiedBooking = false;
      if (reviewerMember) {
        const [bookingRow] = await ctx.db
          .select({ id: serviceBookings.id })
          .from(serviceBookings)
          .innerJoin(services, eq(services.id, serviceBookings.serviceId))
          .where(and(eq(services.businessId, input.businessId), eq(serviceBookings.memberId, reviewerMember.id), eq(serviceBookings.status, 'completed')))
          .limit(1);
        isVerifiedBooking = !!bookingRow;
      }

      // FEATURE: Enhanced Review System — the optional AI second opinion,
      // only for the risk scorer's own borderline zone (real reviews
      // above HIGH_RISK_THRESHOLD are already flagged, real reviews
      // below LOW_RISK_THRESHOLD are already auto-approved — an AI call
      // adds nothing for either clear-cut case, only real per-call cost).
      // Returns null (no-op) when ANTHROPIC_API_KEY is unset, same as
      // this app's other 11 AI features.
      const aiAdvisoryNote =
        score >= LOW_RISK_THRESHOLD && score <= HIGH_RISK_THRESHOLD
          ? await checkReviewAuthenticity({ rating: input.rating, reviewText: reviewTextPlain ?? '', ruleBasedReasons: reasons.map((r) => r.label) })
          : null;

      let result;
      try {
        [result] = await ctx.db
          .insert(businessReviews)
          .values({
            businessId: input.businessId,
            reviewerId: ctx.userId,
            rating: input.rating,
            reviewText: reviewTextPlain,
            reviewTextHtml,
            riskScore: score,
            moderationStatus,
            flaggedReason,
            moderationNotes: formatModerationNotes(reasons, score),
            isVerifiedBooking,
            aiAdvisoryNote,
          })
          .returning();
      } catch (err) {
        if (getPgErrorCode(err) === UNIQUE_VIOLATION) {
          throw new TRPCError({ code: 'CONFLICT', message: 'You already reviewed this business' });
        }
        throw err;
      }

      // Profile Enhancement Phase 2.6 — "Helpful" keys off reviews
      // written (business_reviews + classified_ratings combined).
      await awardBadgesForUser(ctx.db, ctx.userId);
      // Admin Panel V2 Phase 1A — "First Review" achievement, same
      // resolve-member-then-check shape as checkBusinessListedAchievement
      // above. Awarded on submission like the badge above, not gated on
      // moderation approval — same posture as the notification below.
      if (reviewerMember) await checkFirstReviewAchievement(ctx.db, reviewerMember.id);

      // The owner is told only after an admin approves the review (see lib/review-notify.ts).

      return result;
    }),

  // Task 4's "/business-directory/[id] approved reviews only" — public,
  // no auth required, same posture as `getById` itself.
  getReviews: publicProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db
        .select({
          id: businessReviews.id,
          rating: businessReviews.rating,
          reviewText: businessReviews.reviewText,
          reviewTextHtml: businessReviews.reviewTextHtml,
          ownerReplyText: businessReviews.ownerReplyText,
          ownerRepliedAt: businessReviews.ownerRepliedAt,
          createdAt: businessReviews.createdAt,
          reviewerName: user.name,
          // FEATURE: Enhanced Review System.
          isVerifiedBooking: businessReviews.isVerifiedBooking,
        })
        .from(businessReviews)
        .innerJoin(user, eq(user.id, businessReviews.reviewerId))
        .where(and(eq(businessReviews.businessId, input.businessId), eq(businessReviews.moderationStatus, 'approved')))
        .orderBy(desc(businessReviews.createdAt));

      if (rows.length === 0) return [];

      // FEATURE: Enhanced Review System — live-counted per review
      // (see review-helpful-votes.ts for why this isn't a stored
      // counter column), plus the viewer's own vote when signed in, so
      // the client can render which button is already active.
      const reviewIds = rows.map((r) => r.id);
      const [voteCounts, myVotes] = await Promise.all([
        ctx.db
          .select({ reviewId: reviewHelpfulVotes.reviewId, isHelpful: reviewHelpfulVotes.isHelpful, total: count() })
          .from(reviewHelpfulVotes)
          .where(inArray(reviewHelpfulVotes.reviewId, reviewIds))
          .groupBy(reviewHelpfulVotes.reviewId, reviewHelpfulVotes.isHelpful),
        ctx.userId
          ? ctx.db
              .select({ reviewId: reviewHelpfulVotes.reviewId, isHelpful: reviewHelpfulVotes.isHelpful })
              .from(reviewHelpfulVotes)
              .where(and(inArray(reviewHelpfulVotes.reviewId, reviewIds), eq(reviewHelpfulVotes.userId, ctx.userId)))
          : Promise.resolve([]),
      ]);

      const myVoteByReview = new Map(myVotes.map((v) => [v.reviewId, v.isHelpful]));

      return rows.map((r) => {
        const counts = voteCounts.filter((v) => v.reviewId === r.id);
        return {
          ...r,
          helpfulCount: Number(counts.find((v) => v.isHelpful)?.total ?? 0),
          unhelpfulCount: Number(counts.find((v) => !v.isHelpful)?.total ?? 0),
          myVote: myVoteByReview.has(r.id) ? myVoteByReview.get(r.id)! : null,
        };
      });
    }),

  // FEATURE: Enhanced Review System — one vote per (review, user).
  // Voting the same value again removes the vote (toggle-off);
  // switching value updates it; no prior vote inserts one. Real
  // reviewer-verification note: `businessReviews.reviewerId` FKs to
  // `user`, not `members` — a viewer without a completed member
  // profile can still vote, same auth bar as the review submission
  // form itself (protectedProcedure, not a members-only gate).
  toggleHelpfulVote: protectedProcedure
    .input(z.object({ reviewId: z.string().uuid(), isHelpful: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db
        .select({ id: reviewHelpfulVotes.id, isHelpful: reviewHelpfulVotes.isHelpful })
        .from(reviewHelpfulVotes)
        .where(and(eq(reviewHelpfulVotes.reviewId, input.reviewId), eq(reviewHelpfulVotes.userId, ctx.userId)))
        .limit(1);

      if (existing && existing.isHelpful === input.isHelpful) {
        await ctx.db.delete(reviewHelpfulVotes).where(eq(reviewHelpfulVotes.id, existing.id));
        return { myVote: null };
      }
      if (existing) {
        await ctx.db.update(reviewHelpfulVotes).set({ isHelpful: input.isHelpful }).where(eq(reviewHelpfulVotes.id, existing.id));
        return { myVote: input.isHelpful };
      }
      await ctx.db.insert(reviewHelpfulVotes).values({ reviewId: input.reviewId, userId: ctx.userId, isHelpful: input.isHelpful });
      return { myVote: input.isHelpful };
    }),

  // Business Directory Phase 1.3 — unbriefed but necessary: task 3's
  // "badges above rating" presupposes a rating summary is displayed at
  // all, but nothing computes/returns one anywhere yet (getReviews above
  // returns individual review rows, no aggregate). Live aggregate over
  // approved reviews, same computation shape as the nightly job's own
  // `ratingAggregate` (not shared code — this is a public read path with
  // its own tiny query, the job's version isn't exported).
  getRatingSummary: publicProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({ avgRating: sql<number | null>`avg(${businessReviews.rating})`, reviewCount: sql<number>`count(*)` })
        .from(businessReviews)
        .where(and(eq(businessReviews.businessId, input.businessId), eq(businessReviews.moderationStatus, 'approved')));

      return { avgRating: row?.avgRating != null ? Number(row.avgRating) : null, reviewCount: Number(row?.reviewCount ?? 0) };
    }),

  // Business Directory Phase 8.3 -- "business.getCredentialsSummary,
  // public, returns structured object" (task 2's own literal wording).
  // One public query bundling every credential task 1 lists, each
  // field null/0-and-omittable on the client rather than throwing for
  // missing optional data -- a business with no founded year, no
  // certifications, and no reviews yet still returns a valid summary,
  // just a sparser one. Reuses getRatingSummary's own query shape
  // (right above) rather than calling that procedure internally --
  // tRPC procedures aren't meant to invoke each other server-side in
  // this codebase (checked: no existing procedure does), so the same
  // three-line aggregate query is inlined here instead.
  //
  // "Number of products listed" now counts real, active `products`
  // rows (Business Directory Phase 9.1's own dedicated table) --
  // Phase 8.3's own flagged TODO ("revisit once a real products table
  // exists", BLOCKERS.md #151) is what this switch resolves. See
  // BLOCKERS.md #153.
  //
  // "Years in business" is computed here from , never
  // stored -- see businesses.ts's own comment on that column.
  getCredentialsSummary: publicProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [business] = await ctx.db
        .select({
          foundedYear: businesses.foundedYear,
          employeeCount: businesses.employeeCount,
          verificationLevel: businesses.verificationLevel,
        })
        .from(businesses)
        .where(eq(businesses.id, input.businessId))
        .limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });

      const [certRow] = await ctx.db
        .select({ total: count() })
        .from(certifications)
        .where(eq(certifications.businessId, input.businessId));

      const [reviewRow] = await ctx.db
        .select({ avgRating: sql<number | null>`avg(${businessReviews.rating})`, reviewCount: sql<number>`count(*)` })
        .from(businessReviews)
        .where(and(eq(businessReviews.businessId, input.businessId), eq(businessReviews.moderationStatus, 'approved')));

      const [productRow] = await ctx.db
        .select({ total: count() })
        .from(products)
        .where(and(eq(products.businessId, input.businessId), eq(products.isActive, true)));

      const currentYear = new Date().getFullYear();

      return {
        foundedYear: business.foundedYear,
        yearsInBusiness: business.foundedYear != null ? currentYear - business.foundedYear : null,
        certificationCount: Number(certRow?.total ?? 0),
        verificationLevel: business.verificationLevel,
        avgRating: reviewRow?.avgRating != null ? Number(reviewRow.avgRating) : null,
        reviewCount: Number(reviewRow?.reviewCount ?? 0),
        productCount: Number(productRow?.total ?? 0),
        employeeCount: business.employeeCount,
      };
    }),

  // FEATURE: Verification System + Digital Badges — public read of the
  // 4 real attribute badges (admin.assignBadge/removeBadge in
  // admin-business-badges.ts manage them). Same standalone-query
  // pattern as getCredentialsSummary above, not folded into `getById`'s
  // own already-large response.
  getAttributeBadges: publicProcedure.input(z.object({ businessId: z.string().uuid() })).query(async ({ ctx, input }) => {
    return ctx.db.select({ badgeType: businessAttributeBadges.badgeType }).from(businessAttributeBadges).where(eq(businessAttributeBadges.businessId, input.businessId));
  }),

  // SEO Phase 2.1 -- `priceRange` (task 3, optional, "if pricing
  // available") reconciled to a real min/max aggregate over this
  // business's own *active* products, same active-only filter
  // `getProducts`/`getCredentialsSummary`'s own `productRow` already use
  // -- a fresh, dedicated query rather than reusing `getProducts`'s
  // page-1 teaser (which is paginated and would silently under-report
  // the true min/max once a business has more than one page of
  // products). Returns `null` (never a fabricated single-currency
  // range) when there are no active products, or when the active
  // products span more than one distinct `currency` -- picking one of
  // several real currencies to label a combined range would misrepresent
  // the other currency's prices, so this deliberately declines to guess
  // rather than silently mislabeling. See BLOCKERS.md #169.
  getPriceRange: publicProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({
          min: sql<string | null>`min(${products.unitPrice})`,
          max: sql<string | null>`max(${products.unitPrice})`,
          distinctCurrencies: sql<number>`count(distinct ${products.currency})`,
          currency: sql<string | null>`max(${products.currency})`,
        })
        .from(products)
        .where(and(eq(products.businessId, input.businessId), eq(products.isActive, true)));

      if (!row || row.min == null || row.max == null || Number(row.distinctCurrencies) !== 1) return null;

      return { min: Number(row.min), max: Number(row.max), currency: row.currency ?? 'AED' };
    }),

  // Business Directory Phase 9.3 -- task 2's own literal
  // "business.setBulkOrderInfo (owner sets capability + thresholds)"
  // reconciled to the real `businesses` namespace, same "business.X to
  // businesses.X" pattern every prior phase has made (e.g. Business
  // Directory Phase 1.2's `respondToReview`). Owner-only (admin
  // override), same ownership-check shape as `setSupplierTypes` above.
  // Always replaces the full tier set (not incremental/additive edits)
  // -- same "edit form re-submits everything" convention `updateProduct`'s
  // own photo handling and `setSupplierTypes` both already use. Tiers
  // are validated (non-negative qty/discountPercent, discountPercent
  // capped at 0-100) and sorted ascending by qty server-side, not
  // trusted from client order, so `getBulkOrderInfo`/the tier table UI
  // always render a consistent low-to-high progression regardless of
  // what order the owner added rows in. `bulkOrderCapable` can be
  // toggled off independently of the stored tiers -- disabling never
  // clears `bulkOrderMinQuantity`/`bulkOrderDiscountTiers`, so a
  // business re-enabling later doesn't have to retype them; all
  // display of the badge/table gates on `bulkOrderCapable` alone. See
  // BLOCKERS.md.
  setBulkOrderInfo: protectedProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        bulkOrderCapable: z.boolean(),
        bulkOrderMinQuantity: z.number().int().min(1).nullable().optional(),
        tiers: z
          .array(
            z.object({
              qty: z.number().int().min(1),
              discountPercent: z.number().min(0).max(100),
            })
          )
          .max(20)
          .optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (ctx.session.user.role !== 'admin' && business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN' });

      const patch: Partial<typeof businesses.$inferInsert> = {
        bulkOrderCapable: input.bulkOrderCapable,
        updatedAt: new Date(),
      };
      if (input.bulkOrderMinQuantity !== undefined) patch.bulkOrderMinQuantity = input.bulkOrderMinQuantity;
      if (input.tiers !== undefined) {
        patch.bulkOrderDiscountTiers = [...input.tiers].sort((a, b) => a.qty - b.qty);
      }

      const [updated] = await ctx.db
        .update(businesses)
        .set(patch)
        .where(eq(businesses.id, input.businessId))
        .returning({
          id: businesses.id,
          bulkOrderCapable: businesses.bulkOrderCapable,
          bulkOrderMinQuantity: businesses.bulkOrderMinQuantity,
          bulkOrderDiscountTiers: businesses.bulkOrderDiscountTiers,
        });

      return updated;
    }),

  // Business Directory Phase 9.3 -- task 2's own literal
  // "business.getBulkOrderInfo (public)," reconciled to `businesses`
  // same as `setBulkOrderInfo` above. Public, gracefully empty for a
  // business with no bulk info ever set (never throws) -- same
  // "sparser but still valid" posture as `getCredentialsSummary`
  // right above.
  getBulkOrderInfo: publicProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({
          bulkOrderCapable: businesses.bulkOrderCapable,
          bulkOrderMinQuantity: businesses.bulkOrderMinQuantity,
          bulkOrderDiscountTiers: businesses.bulkOrderDiscountTiers,
        })
        .from(businesses)
        .where(eq(businesses.id, input.businessId))
        .limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });

      return {
        bulkOrderCapable: row.bulkOrderCapable,
        bulkOrderMinQuantity: row.bulkOrderMinQuantity,
        tiers: row.bulkOrderDiscountTiers,
      };
    }),

  // Task 3 — owner-only, max 500 chars (task's own literal cap). Gated
  // to already-`approved` reviews: replying to a still-pending or
  // rejected/spam review is a wasted action (task 4 never surfaces
  // anything but approved reviews publicly anyway, so an earlier reply
  // would have nowhere to display until/unless it's later approved).
  respondToReview: protectedProcedure
    .input(z.object({ reviewId: z.string().uuid(), replyText: z.string().trim().min(1).max(500) }))
    .mutation(async ({ ctx, input }) => {
      const [review] = await ctx.db
        .select({ businessId: businessReviews.businessId, moderationStatus: businessReviews.moderationStatus })
        .from(businessReviews)
        .where(eq(businessReviews.id, input.reviewId))
        .limit(1);
      if (!review) throw new TRPCError({ code: 'NOT_FOUND', message: 'Review not found' });
      if (review.moderationStatus !== 'approved') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Only approved reviews can be replied to' });
      }

      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, review.businessId)).limit(1);
      if (!business || business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN' });

      const [updated] = await ctx.db
        .update(businessReviews)
        .set({ ownerReplyText: input.replyText, ownerRepliedAt: new Date() })
        .where(eq(businessReviews.id, input.reviewId))
        .returning();
      return updated;
    }),

  // SEO Phase 7.2 task 2/3 — "/business-directory/[id]/qa page... only
  // official/business-answered questions." Any signed-in member can ask
  // (no ownership block the way `submitReview` blocks a self-review —
  // asking your own business a question is odd but harmless, not a
  // conflict of interest the way self-reviewing your own rating is).
  askQuestion: protectedProcedure
    .input(z.object({ businessId: z.string().uuid(), question: z.string().trim().min(5, 'Question is too short').max(500) }))
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ id: businesses.id }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });

      const [result] = await ctx.db
        .insert(businessQa)
        .values({ businessId: input.businessId, askedByUserId: ctx.userId, question: input.question })
        .returning();
      return result;
    }),

  // Owner-only, same `businesses.ownerId !== ctx.userId` gate as
  // `respondToReview` right above — "official/business-answered" (task
  // 3) means the OWNER answers, not open community replies.
  answerQuestion: protectedProcedure
    .input(z.object({ id: z.string().uuid(), answerText: z.string().trim().min(1).max(2000) }))
    .mutation(async ({ ctx, input }) => {
      const [row] = await ctx.db.select({ businessId: businessQa.businessId }).from(businessQa).where(eq(businessQa.id, input.id)).limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Question not found' });

      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, row.businessId)).limit(1);
      if (!business || business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN' });

      const [updated] = await ctx.db
        .update(businessQa)
        .set({ answerText: input.answerText, answeredByUserId: ctx.userId, answeredAt: new Date(), status: 'pending' })
        .where(eq(businessQa.id, input.id))
        .returning();
      return updated;
    }),

  // Public, approved by an admin, answered-only — task 3's own "exclude unanswered questions"
  // (this is also the exact set the FAQPage schema on the /qa page
  // reads, see BLOCKERS.md). Unanswered questions are only ever visible
  // to the business owner, via `getMyBusinessQuestions` below.
  getQA: publicProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return ctx.db
        .select({ id: businessQa.id, question: businessQa.question, answerText: businessQa.answerText, answeredAt: businessQa.answeredAt })
        .from(businessQa)
        .where(and(eq(businessQa.businessId, input.businessId), isNotNull(businessQa.answerText), eq(businessQa.status, 'approved')))
        .orderBy(desc(businessQa.answeredAt));
    }),

  // Owner-only dashboard view — every question including unanswered
  // ones (so an owner actually sees what's waiting on them), asker name
  // included since this is a private, owner-only view (same "no public
  // exposure of who asked" posture task 3's "only answered" filter
  // already implies for the public side).
  getMyBusinessQuestions: protectedProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business || business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN' });

      return ctx.db
        .select({
          id: businessQa.id,
          question: businessQa.question,
          answerText: businessQa.answerText,
          answeredAt: businessQa.answeredAt,
          createdAt: businessQa.createdAt,
          askerName: user.name,
        })
        .from(businessQa)
        .innerJoin(user, eq(user.id, businessQa.askedByUserId))
        .where(eq(businessQa.businessId, input.businessId))
        .orderBy(desc(businessQa.createdAt));
    }),

  // Business Directory Phase 1.4 — "business owner + admin" per task
  // 2's own wording. Always starts unpublished: creating one *is* the
  // "owner submits" step (task 1's schema has only a single
  // `is_published` flag, no separate pending state to model a distinct
  // submission action against).
  createCaseStudy: protectedProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        title: z.string().trim().min(2).max(255),
        slug: caseStudySlugSchema,
        challengeSection: z.string().trim().min(10).max(5000),
        solutionSection: z.string().trim().min(10).max(5000),
        resultsSection: z.string().trim().min(10).max(5000),
        clientName: z.string().trim().max(200).optional(),
        clientIndustry: z.string().trim().max(120).optional(),
        featuredImage: businessImageInputSchema.optional(),
        galleryPhotos: z.array(businessImageInputSchema).max(MAX_CASE_STUDY_GALLERY_PHOTOS).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (ctx.session.user.role !== 'admin' && business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN' });

      await assertCaseStudySlugAvailable(ctx.db, input.slug);

      const featuredImageUrl = input.featuredImage ? await uploadBusinessContentImage(input.featuredImage, 'case-studies') : null;
      const galleryPhotos = input.galleryPhotos ? await Promise.all(input.galleryPhotos.map((img) => uploadBusinessContentImage(img, 'case-studies'))) : [];

      try {
        const [created] = await ctx.db
          .insert(caseStudies)
          .values({
            businessId: input.businessId,
            title: input.title,
            slug: input.slug,
            challengeSection: input.challengeSection,
            solutionSection: input.solutionSection,
            resultsSection: input.resultsSection,
            clientName: input.clientName || null,
            clientIndustry: input.clientIndustry || null,
            featuredImageUrl,
            galleryPhotos,
          })
          .returning();
        return created;
      } catch (err) {
        if (getPgErrorCode(err) === UNIQUE_VIOLATION) {
          throw new TRPCError({ code: 'CONFLICT', message: 'That slug is already in use — choose a different one.' });
        }
        throw err;
      }
    }),

  // Task 3's "/business-directory/[id]/case-studies" list — public,
  // published only.
  getCaseStudies: publicProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return ctx.db
        .select({
          id: caseStudies.id,
          title: caseStudies.title,
          slug: caseStudies.slug,
          featuredImageUrl: caseStudies.featuredImageUrl,
          clientName: caseStudies.clientName,
          clientIndustry: caseStudies.clientIndustry,
          createdAt: caseStudies.createdAt,
        })
        .from(caseStudies)
        .where(and(eq(caseStudies.businessId, input.businessId), eq(caseStudies.isPublished, true)))
        .orderBy(desc(caseStudies.createdAt));
    }),

  // Unbriefed but necessary: task 3's own dedicated detail route
  // (`/business-directory/[id]/case-study/[slug]`) needs a single-item
  // fetch — `getCaseStudies` above only returns list-view fields.
  getCaseStudy: publicProcedure
    .input(z.object({ slug: z.string().trim().min(1) }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select()
        .from(caseStudies)
        .where(and(eq(caseStudies.slug, input.slug), eq(caseStudies.isPublished, true)))
        .limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Case study not found' });
      return row;
    }),

  // Unbriefed but necessary: without this, an owner who just submitted
  // a case study has no way to see it at all until an admin publishes
  // it (`getCaseStudies` above only ever shows published rows).
  getMyCaseStudies: protectedProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (ctx.session.user.role !== 'admin' && business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN' });

      return ctx.db.select().from(caseStudies).where(eq(caseStudies.businessId, input.businessId)).orderBy(desc(caseStudies.createdAt));
    }),

  // Task 2's "admin approves" — the real gate. `isPublished` defaults to
  // `true` (approve) but also accepts `false` so the same procedure
  // covers un-publishing something that was approved by mistake, rather
  // than needing a second mutation for that.
  publishCaseStudy: adminProcedure
    .input(z.object({ id: z.string().uuid(), isPublished: z.boolean().default(true) }))
    .mutation(async ({ ctx, input }) => {
      const [updated] = await ctx.db
        .update(caseStudies)
        .set({ isPublished: input.isPublished, updatedAt: new Date() })
        .where(eq(caseStudies.id, input.id))
        .returning();
      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Case study not found' });
      return updated;
    }),

  // Unbriefed but necessary: without this, "admin approves" has nowhere
  // to discover what's awaiting approval — unpublished rows sort first.
  adminListCaseStudies: adminProcedure
    .input(z.object({ page: z.number().int().min(1).default(1) }))
    .query(async ({ ctx, input }) => {
      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({ caseStudy: caseStudies, businessName: businesses.name })
          .from(caseStudies)
          .innerJoin(businesses, eq(businesses.id, caseStudies.businessId))
          .orderBy(asc(caseStudies.isPublished), desc(caseStudies.createdAt))
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(caseStudies),
      ]);

      const total = totalRows[0]?.total ?? 0;
      return {
        items: rows.map((r) => ({ ...r.caseStudy, businessName: r.businessName })),
        page: input.page,
        pageSize: ADMIN_PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
      };
    }),

  // Business Directory Phase 2.1 task 2 — "owner/manager only." This
  // schema has no "manager" concept anywhere (`businesses.ownerId` is a
  // single owner, no staff/collaborator table exists) — same owner-or-
  // admin gate as Business Directory Phase 1.4's case studies. Unlike
  // case studies, there's no separate submit/approve workflow here:
  // task 2 doesn't ask for one, and a business's own service catalog is
  // already self-service-editable elsewhere in this app (social links,
  // media) without admin gatekeeping.
  addService: protectedProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        name: z.string().trim().min(2).max(200),
        description: z.string().trim().max(2000).optional(),
        price: z.number().min(0).optional(),
        currency: z.string().trim().length(3).optional(),
        durationMinutes: z.number().int().min(1).max(1440).optional(),
        category: z.string().trim().max(120).optional(),
        isActive: z.boolean().optional(),
        photos: z.array(businessImageInputSchema).max(MAX_SERVICE_PHOTOS).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (ctx.session.user.role !== 'admin' && business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN' });

      const [created] = await ctx.db
        .insert(services)
        .values({
          businessId: input.businessId,
          name: input.name,
          description: input.description || null,
          price: input.price != null ? String(input.price) : null,
          currency: input.currency ? input.currency.toUpperCase() : 'AED',
          durationMinutes: input.durationMinutes ?? null,
          category: input.category || null,
          isActive: input.isActive ?? true,
        })
        .returning();

      let photos: string[] = [];
      if (input.photos && input.photos.length > 0) {
        photos = await Promise.all(input.photos.map((img) => uploadBusinessContentImage(img, 'services')));
        await ctx.db.insert(servicePhotos).values(photos.map((photoUrl) => ({ serviceId: created.id, photoUrl })));
      }

      return { ...created, photos };
    }),

  // `photos`, when provided, replaces the service's entire photo set
  // (deleted then re-inserted) rather than appending — the simpler of
  // the two mental models for an edit form that always re-submits every
  // field, and this task never asked for per-photo add/remove.
  updateService: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        name: z.string().trim().min(2).max(200).optional(),
        description: z.string().trim().max(2000).nullable().optional(),
        price: z.number().min(0).nullable().optional(),
        currency: z.string().trim().length(3).optional(),
        durationMinutes: z.number().int().min(1).max(1440).nullable().optional(),
        category: z.string().trim().max(120).nullable().optional(),
        isActive: z.boolean().optional(),
        photos: z.array(businessImageInputSchema).max(MAX_SERVICE_PHOTOS).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db.select({ businessId: services.businessId }).from(services).where(eq(services.id, input.id)).limit(1);
      if (!existing) throw new TRPCError({ code: 'NOT_FOUND', message: 'Service not found' });
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, existing.businessId)).limit(1);
      if (!business || (ctx.session.user.role !== 'admin' && business.ownerId !== ctx.userId)) throw new TRPCError({ code: 'FORBIDDEN' });

      const { id, photos, price, currency, ...rest } = input;
      const [updated] = await ctx.db
        .update(services)
        .set({
          ...rest,
          ...(price !== undefined ? { price: price != null ? String(price) : null } : {}),
          ...(currency !== undefined ? { currency: currency.toUpperCase() } : {}),
          updatedAt: new Date(),
        })
        .where(eq(services.id, id))
        .returning();

      let uploadedPhotos: string[] | undefined;
      if (photos) {
        await ctx.db.delete(servicePhotos).where(eq(servicePhotos.serviceId, id));
        uploadedPhotos = await Promise.all(photos.map((img) => uploadBusinessContentImage(img, 'services')));
        if (uploadedPhotos.length > 0) {
          await ctx.db.insert(servicePhotos).values(uploadedPhotos.map((photoUrl) => ({ serviceId: id, photoUrl })));
        }
      }

      return { ...updated, ...(uploadedPhotos ? { photos: uploadedPhotos } : {}) };
    }),

  deleteService: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db.select({ businessId: services.businessId }).from(services).where(eq(services.id, input.id)).limit(1);
      if (!existing) throw new TRPCError({ code: 'NOT_FOUND', message: 'Service not found' });
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, existing.businessId)).limit(1);
      if (!business || (ctx.session.user.role !== 'admin' && business.ownerId !== ctx.userId)) throw new TRPCError({ code: 'FORBIDDEN' });

      // service_photos cascades via FK — no separate cleanup needed.
      await ctx.db.delete(services).where(eq(services.id, input.id));
      return { id: input.id };
    }),

  // Task 3's "/business-directory/[id] Services section" — public,
  // active-only. `sortBy` covers task 2's own "price/popularity" ask
  // plus a plain newest default.
  // Unbriefed but necessary: Business Directory Phase 2.2 task 3's own
  // dedicated service detail route (hosting the calendar) needs a
  // single-item fetch — `getServices` only ever returns list-view rows,
  // and task 2.1 never built a per-service detail page for this to
  // already exist.
  getService: publicProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db.select().from(services).where(and(eq(services.id, input.id), eq(services.isActive, true))).limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Service not found' });
      const [withPhotos] = await attachServicePhotos(ctx.db, [row]);
      return withPhotos;
    }),

  getServices: publicProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        page: z.number().int().min(1).default(1),
        sortBy: z.enum(['newest', 'price_asc', 'price_desc', 'popularity']).default('newest'),
      })
    )
    .query(async ({ ctx, input }) => {
      const where = and(eq(services.businessId, input.businessId), eq(services.isActive, true));
      const orderBy =
        input.sortBy === 'price_asc'
          ? asc(services.price)
          : input.sortBy === 'price_desc'
            ? desc(services.price)
            : input.sortBy === 'popularity'
              ? desc(services.inquiryCount)
              : desc(services.createdAt);

      const [rows, totalRows] = await Promise.all([
        ctx.db.select().from(services).where(where).orderBy(orderBy).limit(SERVICE_PAGE_SIZE).offset((input.page - 1) * SERVICE_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(services).where(where),
      ]);

      const total = totalRows[0]?.total ?? 0;
      return {
        items: await attachServicePhotos(ctx.db, rows),
        page: input.page,
        pageSize: SERVICE_PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / SERVICE_PAGE_SIZE)),
      };
    }),

  // Unbriefed but necessary: `getServices` above only ever shows active
  // services — without this, an owner who deactivates a service (or is
  // still setting one up) has no way to see or manage it from
  // `/business-settings/services`.
  getMyServices: protectedProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (ctx.session.user.role !== 'admin' && business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN' });

      const rows = await ctx.db.select().from(services).where(eq(services.businessId, input.businessId)).orderBy(desc(services.createdAt));
      return attachServicePhotos(ctx.db, rows);
    }),

  // Task 3's "Inquire" button — this app has no booking/checkout system
  // for businesses anywhere (confirmed in Business Directory Phase
  // 1.2's own review of `transactions.ts`), so "Inquire" is the
  // business's existing contact channels (phone/WhatsApp/email),
  // revealed the same way `getById`'s `contactInfoVisible` already
  // gates them — signed-in only. `inquiryCount` is incremented here as
  // the real "popularity" signal `getServices`' own sort reads.
  inquireService: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [service] = await ctx.db.select({ businessId: services.businessId }).from(services).where(eq(services.id, input.id)).limit(1);
      if (!service) throw new TRPCError({ code: 'NOT_FOUND', message: 'Service not found' });
      const [business] = await ctx.db
        .select({ phone: businesses.phone, whatsapp: businesses.whatsapp, email: businesses.email })
        .from(businesses)
        .where(eq(businesses.id, service.businessId))
        .limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });

      await ctx.db.update(services).set({ inquiryCount: sql`${services.inquiryCount} + 1` }).where(eq(services.id, input.id));
      return { phone: business.phone, whatsapp: business.whatsapp, email: business.email };
    }),

  // Business Directory Phase 9.1 — "business.addProduct (owner)"
  // reconciled to the real `businesses` namespace, same reconciliation
  // every prior phase has made — there is no `business` singular
  // router anywhere. Owner-only, same ownership check as `addService`
  // (admin override, `business.ownerId !== ctx.userId` otherwise).
  // `photos`, when given, are uploaded and stored directly as an array
  // of URLs on the row's own `productPhotos` jsonb column — no second
  // table, see products.ts's own header comment on that choice.
  //
  // Business Directory Phase 10.2 — `categoryId`, when given, is
  // resolved via `resolveLeafCategory` above and its own `name` always
  // overwrites `category` (the free-text field), regardless of
  // whether `category` was also passed — once a structured assignment
  // is made, the leaf category's own name is the authoritative label,
  // same "structured data wins over the parallel free-text field it
  // was added to keep working" reasoning as products.ts's own comment
  // on this pair of columns. This keeps Business Directory Phase 9.1's
  // existing `getProducts`/`businesses.list` ilike search over
  // `category` working for newly-categorized products with no separate
  // backfill migration needed.
  addProduct: protectedProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        name: z.string().trim().min(2).max(200),
        sku: z.string().trim().max(100).optional(),
        description: z.string().trim().max(2000).optional(),
        category: z.string().trim().max(120).optional(),
        categoryId: z.string().uuid().optional(),
        unitPrice: z.number().min(0),
        currency: z.string().trim().length(3).optional(),
        minOrderQuantity: z.number().int().min(1).optional(),
        moqUnit: z.enum(MOQ_UNIT_VALUES).optional(),
        leadTimeDays: z.number().int().min(0).max(3650).optional(),
        isActive: z.boolean().optional(),
        photos: z.array(businessImageInputSchema).max(MAX_PRODUCT_PHOTOS).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (ctx.session.user.role !== 'admin' && business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN' });

      const leafCategory = input.categoryId ? await resolveLeafCategory(input.categoryId) : null;

      const productPhotos =
        input.photos && input.photos.length > 0 ? await Promise.all(input.photos.map((img) => uploadBusinessContentImage(img, 'products'))) : [];

      const [created] = await ctx.db
        .insert(products)
        .values({
          businessId: input.businessId,
          name: input.name,
          sku: input.sku || null,
          description: input.description || null,
          category: leafCategory ? leafCategory.name : input.category || null,
          categoryId: input.categoryId ?? null,
          unitPrice: String(input.unitPrice),
          currency: input.currency ? input.currency.toUpperCase() : 'AED',
          minOrderQuantity: input.minOrderQuantity ?? 1,
          moqUnit: input.moqUnit ?? 'pieces',
          leadTimeDays: input.leadTimeDays ?? null,
          productPhotos,
          isActive: input.isActive ?? true,
        })
        .returning();

      return created;
    }),

  // `photos`, when provided, replaces the product's entire photo array
  // (not appended) — same "edit form re-submits everything" convention
  // as `updateService`'s own photo handling. `categoryId` follows the
  // same nullable-optional convention as `sku`/`description` above it —
  // `undefined` leaves the existing assignment untouched, `null`
  // explicitly clears it back to uncategorized, a real uuid re-resolves
  // and re-validates against `resolveLeafCategory` exactly like
  // `addProduct`.
  updateProduct: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        name: z.string().trim().min(2).max(200).optional(),
        sku: z.string().trim().max(100).nullable().optional(),
        description: z.string().trim().max(2000).nullable().optional(),
        category: z.string().trim().max(120).nullable().optional(),
        categoryId: z.string().uuid().nullable().optional(),
        unitPrice: z.number().min(0).optional(),
        currency: z.string().trim().length(3).optional(),
        minOrderQuantity: z.number().int().min(1).optional(),
        moqUnit: z.enum(MOQ_UNIT_VALUES).optional(),
        leadTimeDays: z.number().int().min(0).max(3650).nullable().optional(),
        isActive: z.boolean().optional(),
        photos: z.array(businessImageInputSchema).max(MAX_PRODUCT_PHOTOS).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db.select({ businessId: products.businessId }).from(products).where(eq(products.id, input.id)).limit(1);
      if (!existing) throw new TRPCError({ code: 'NOT_FOUND', message: 'Product not found' });
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, existing.businessId)).limit(1);
      if (!business || (ctx.session.user.role !== 'admin' && business.ownerId !== ctx.userId)) throw new TRPCError({ code: 'FORBIDDEN' });

      const { id, photos, unitPrice, currency, categoryId, category, ...rest } = input;

      // `categoryId === null` explicitly clears the assignment (and,
      // since there's no leaf name to derive from anymore, leaves
      // `category` exactly as the caller separately passed it — no
      // implicit clearing of the free-text field just because the
      // structured one was cleared). A real uuid resolves + overwrites
      // `category` from the leaf's own name, same as `addProduct`.
      const leafCategory = categoryId ? await resolveLeafCategory(categoryId) : null;

      let productPhotos: string[] | undefined;
      if (photos) {
        productPhotos = photos.length > 0 ? await Promise.all(photos.map((img) => uploadBusinessContentImage(img, 'products'))) : [];
      }

      const [updated] = await ctx.db
        .update(products)
        .set({
          ...rest,
          ...(categoryId !== undefined ? { categoryId } : {}),
          // `category`'s own inclusion is keyed off `category` itself
          // (not `categoryId`) — a caller can explicitly set/clear the
          // free-text field independently of touching `categoryId` at
          // all; `leafCategory` (only set when a real `categoryId` was
          // resolved) always wins over whatever `category` value was
          // also passed, same "structured wins" rule as `addProduct`.
          ...(leafCategory ? { category: leafCategory.name } : category !== undefined ? { category } : {}),
          ...(unitPrice !== undefined ? { unitPrice: String(unitPrice) } : {}),
          ...(currency !== undefined ? { currency: currency.toUpperCase() } : {}),
          ...(productPhotos !== undefined ? { productPhotos } : {}),
          updatedAt: new Date(),
        })
        .where(eq(products.id, id))
        .returning();

      return updated;
    }),

  deleteProduct: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db.select({ businessId: products.businessId }).from(products).where(eq(products.id, input.id)).limit(1);
      if (!existing) throw new TRPCError({ code: 'NOT_FOUND', message: 'Product not found' });
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, existing.businessId)).limit(1);
      if (!business || (ctx.session.user.role !== 'admin' && business.ownerId !== ctx.userId)) throw new TRPCError({ code: 'FORBIDDEN' });

      await ctx.db.delete(products).where(eq(products.id, input.id));
      return { id: input.id };
    }),

  // Task 2's "public, paginated, searchable" + task 5's price/MOQ/
  // lead-time range filters. `businessId` is optional (see
  // BLOCKERS.md #153 for the full "your call" reasoning): given, this
  // scopes to one business's catalog for the
  // "/business-directory/[id]/products" grid (task 3); omitted, it
  // searches active products across every *published* business, which
  // is what backs task 4's "site-wide search... finds products" half —
  // `businesses.list`'s own reconciled `search` clause above covers the
  // "...+ businesses" half of that same example. `search` here is
  // task 2's own literal "searchable" requirement — `ilike` on
  // name/description/sku/category, applied server-side.
  getProducts: publicProcedure
    .input(
      z.object({
        businessId: z.string().uuid().optional(),
        page: z.number().int().min(1).default(1),
        search: z.string().trim().max(200).optional(),
        category: z.string().trim().max(120).optional(),
        // Business Directory Phase 10.2 — task 4's `/categories/[slug]`
        // own "products whose categoryId is in that set" aggregation
        // (the resolved category itself plus every descendant, from
        // `categories.getDescendantIds`), folded into this existing
        // filter set rather than a second dedicated procedure — same
        // "list already has the filter" convention as Business
        // Directory Phase 10.1's own emirate/city filters on this
        // same `list`-style pattern.
        categoryIds: z.array(z.string().uuid()).optional(),
        minPrice: z.number().min(0).optional(),
        maxPrice: z.number().min(0).optional(),
        minMoq: z.number().int().min(0).optional(),
        maxMoq: z.number().int().min(0).optional(),
        minLeadTimeDays: z.number().int().min(0).optional(),
        maxLeadTimeDays: z.number().int().min(0).optional(),
        sortBy: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [eq(products.isActive, true), eq(businesses.status, 'published')];
      if (input.businessId) conditions.push(eq(products.businessId, input.businessId));
      if (input.category) conditions.push(ilike(products.category, `%${input.category}%`));
      if (input.categoryIds && input.categoryIds.length > 0) conditions.push(inArray(products.categoryId, input.categoryIds));
      if (input.minPrice != null) conditions.push(gte(products.unitPrice, String(input.minPrice)));
      if (input.maxPrice != null) conditions.push(lte(products.unitPrice, String(input.maxPrice)));
      if (input.minMoq != null) conditions.push(gte(products.minOrderQuantity, input.minMoq));
      if (input.maxMoq != null) conditions.push(lte(products.minOrderQuantity, input.maxMoq));
      // Range filters against a nullable column (`leadTimeDays`) exclude
      // rows with no lead time set — an unspecified lead time can't
      // meaningfully satisfy a "between X and Y days" filter, same
      // reasoning a nullable `price` would if this table had one.
      if (input.minLeadTimeDays != null) conditions.push(gte(products.leadTimeDays, input.minLeadTimeDays));
      if (input.maxLeadTimeDays != null) conditions.push(lte(products.leadTimeDays, input.maxLeadTimeDays));
      if (input.search) {
        const term = `%${input.search}%`;
        conditions.push(
          or(ilike(products.name, term), ilike(products.description, term), ilike(products.sku, term), ilike(products.category, term))!
        );
      }
      const where = and(...conditions);

      const [rows, totalRows] = await Promise.all([
        ctx.db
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
            createdAt: products.createdAt,
          })
          .from(products)
          .innerJoin(businesses, eq(businesses.id, products.businessId))
          .where(where)
          .orderBy(
            input.sortBy === 'price_asc' ? asc(products.unitPrice) : input.sortBy === 'price_desc' ? desc(products.unitPrice) : desc(products.createdAt)
          )
          .limit(PRODUCT_PAGE_SIZE)
          .offset((input.page - 1) * PRODUCT_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(products).innerJoin(businesses, eq(businesses.id, products.businessId)).where(where),
      ]);

      const total = totalRows[0]?.total ?? 0;
      return {
        items: rows,
        page: input.page,
        pageSize: PRODUCT_PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / PRODUCT_PAGE_SIZE)),
      };
    }),

  // Unbriefed but necessary, same precedent as `getMyServices`:
  // `/business-settings/products`' own owner CRUD (task 3) needs to see
  // inactive products too, not only what `getProducts`'s public
  // active-only filter shows.
  getMyProducts: protectedProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (ctx.session.user.role !== 'admin' && business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN' });

      return ctx.db.select().from(products).where(eq(products.businessId, input.businessId)).orderBy(desc(products.createdAt));
    }),

  // Business Directory Phase 9.2 — unbriefed but necessary prerequisite
  // for the new `/business-directory/[id]/products/[productId]` detail
  // page (Business Directory Phase 9.1 only ever built the grid, same
  // gap Business Directory Phase 2.2 found and fixed for services with
  // its own `getService`) — public, active-only, same shape as
  // `getService` right above the service equivalents of this section.
  getProduct: publicProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select()
        .from(products)
        .where(and(eq(products.id, input.id), eq(products.isActive, true)))
        .limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Product not found' });
      return row;
    }),

  // Business Directory Phase 9.2 — the task's own literal
  // "business.respondToQuote (supplier submits quote)" reconciled to
  // the real `businesses` namespace, same reconciliation every prior
  // phase has made for a singular `business.` prefix (e.g. Business
  // Directory Phase 1.2's `respondToReview`) — there is no `business`
  // singular router anywhere. Owner-only: `supplierId` on the inserted
  // `quotes` row is whichever business owns the product the quote
  // request targets, resolved server-side (not taken from input) and
  // validated the same `business.ownerId === ctx.userId` (admin
  // override) way every other owner-only business mutation in this
  // router already does. Task 4's "notify buyer via email/WhatsApp" —
  // a quote being submitted is "quote received" from the buyer's own
  // perspective — fires synchronously here, right after the insert,
  // same WhatsApp-preferred/email-fallback pattern `booking.ts`'s own
  // `notify` helper uses (this is an immediate event, not a
  // time-delayed job, so no BullMQ queueing).
  respondToQuote: protectedProcedure
    .input(
      z.object({
        quoteRequestId: z.string().uuid(),
        unitPrice: z.number().min(0),
        totalPrice: z.number().min(0),
        validityDays: z.number().int().min(1).max(365),
        paymentTerms: z.string().trim().max(200).optional(),
        deliveryTimeDays: z.number().int().min(0).max(3650).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [full] = await ctx.db
        .select({
          productName: products.name,
          businessId: businesses.id,
          businessName: businesses.name,
          businessOwnerId: businesses.ownerId,
          quantity: quoteRequests.quantity,
          buyerName: members.name,
          buyerEmail: user.email,
          buyerPhone: members.phone,
        })
        .from(quoteRequests)
        .innerJoin(products, eq(products.id, quoteRequests.productId))
        .innerJoin(businesses, eq(businesses.id, products.businessId))
        .innerJoin(members, eq(members.id, quoteRequests.buyerMemberId))
        .innerJoin(user, eq(user.id, members.userId))
        .where(eq(quoteRequests.id, input.quoteRequestId))
        .limit(1);
      if (!full) throw new TRPCError({ code: 'NOT_FOUND', message: 'Quote request not found' });
      if (ctx.session.user.role !== 'admin' && full.businessOwnerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN' });

      const [created] = await ctx.db
        .insert(quotes)
        .values({
          quoteRequestId: input.quoteRequestId,
          supplierId: full.businessId,
          unitPrice: String(input.unitPrice),
          totalPrice: String(input.totalPrice),
          validityDays: input.validityDays,
          paymentTerms: input.paymentTerms || null,
          deliveryTimeDays: input.deliveryTimeDays ?? null,
        })
        .returning();

      const subject = `New quote received — ${full.productName}`;
      const bodyHtml = `<p>Hi ${full.buyerName}, ${full.businessName} sent you a quote for <strong>${full.productName}</strong> (qty ${full.quantity}): ${input.unitPrice} per unit, total ${input.totalPrice}. <a href="${process.env.NEXT_PUBLIC_APP_URL ?? 'https://abudhabimalayalees.com'}/dashboard/my-quote-requests">View and compare quotes &rarr;</a></p>`;
      let delivered = false;
      if (full.buyerPhone && isWhatsAppConfigured()) {
        const plain = bodyHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        delivered = (await sendWhatsApp(full.buyerPhone, plain)) !== null;
      }
      if (!delivered) {
        await sendEmail({ to: full.buyerEmail, subject, html: bodyHtml });
      }

      return created;
    }),

  // Business Directory Phase 2.2 task 4's "bulk set hours per service"
  // — the whole week is authoritative on every call: existing rows for
  // this service are replaced wholesale, not merged, same "edit form
  // re-submits everything" choice as `updateService`'s own photo
  // handling. A day simply omitted from `days` ends up closed (no row).
  setServiceAvailability: protectedProcedure
    .input(
      z.object({
        serviceId: z.string().uuid(),
        days: z
          .array(
            z.object({
              dayOfWeek: z.number().int().min(0).max(6),
              startTime: timeInputSchema,
              endTime: timeInputSchema,
              isAvailable: z.boolean().default(true),
            })
          )
          .max(7),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [service] = await ctx.db.select({ businessId: services.businessId }).from(services).where(eq(services.id, input.serviceId)).limit(1);
      if (!service) throw new TRPCError({ code: 'NOT_FOUND', message: 'Service not found' });
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, service.businessId)).limit(1);
      if (!business || (ctx.session.user.role !== 'admin' && business.ownerId !== ctx.userId)) throw new TRPCError({ code: 'FORBIDDEN' });

      for (const day of input.days) {
        if (timeToMinutes(day.endTime) <= timeToMinutes(day.startTime)) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: `End time must be after start time (day ${day.dayOfWeek}).` });
        }
      }

      await ctx.db.delete(serviceAvailability).where(eq(serviceAvailability.serviceId, input.serviceId));
      if (input.days.length > 0) {
        await ctx.db.insert(serviceAvailability).values(
          input.days.map((d) => ({
            serviceId: input.serviceId,
            dayOfWeek: d.dayOfWeek,
            startTime: `${d.startTime}:00`,
            endTime: `${d.endTime}:00`,
            isAvailable: d.isAvailable,
          }))
        );
      }

      return ctx.db.select().from(serviceAvailability).where(eq(serviceAvailability.serviceId, input.serviceId)).orderBy(asc(serviceAvailability.dayOfWeek));
    }),

  // Unbriefed but necessary: `/business-settings/availability`'s own
  // matrix (task 4) needs a way to read the current week's hours back,
  // not just write them.
  getServiceAvailability: publicProcedure
    .input(z.object({ serviceId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.select().from(serviceAvailability).where(eq(serviceAvailability.serviceId, input.serviceId)).orderBy(asc(serviceAvailability.dayOfWeek));
    }),

  // Task 2's "returns 30min slots not booked" vs. task 3's own
  // available=green/booked=red calendar — reconciled by returning every
  // slot in the day's availability window tagged with `isBooked`, not
  // filtering booked ones out. A caller that only wants open slots can
  // filter client-side; the calendar UI gets everything it needs in one
  // request. Public — a visitor should be able to see open hours before
  // signing in to book (same posture as `getServices` itself).
  getAvailableSlots: publicProcedure
    .input(z.object({ serviceId: z.string().uuid(), date: dateInputSchema }))
    .query(async ({ ctx, input }) => {
      const [service] = await ctx.db.select({ id: services.id, isActive: services.isActive }).from(services).where(eq(services.id, input.serviceId)).limit(1);
      if (!service || !service.isActive) throw new TRPCError({ code: 'NOT_FOUND', message: 'Service not found' });

      const dayOfWeek = dayOfWeekFromDateString(input.date);
      const [availability] = await ctx.db
        .select()
        .from(serviceAvailability)
        .where(and(eq(serviceAvailability.serviceId, input.serviceId), eq(serviceAvailability.dayOfWeek, dayOfWeek)))
        .limit(1);

      if (!availability || !availability.isAvailable) return { date: input.date, slots: [] };

      const slots = generateSlots(availability.startTime, availability.endTime);
      const bookings = await ctx.db
        .select({ startTime: serviceBookings.startTime })
        .from(serviceBookings)
        .where(
          and(
            eq(serviceBookings.serviceId, input.serviceId),
            eq(serviceBookings.bookingDate, input.date),
            inArray(serviceBookings.status, ['pending', 'confirmed'])
          )
        );
      const bookedTimes = new Set(bookings.map((b) => b.startTime));

      return { date: input.date, slots: slots.map((s) => ({ ...s, isBooked: bookedTimes.has(s.startTime) })) };
    }),

  // Unbriefed but necessary: task 4's own "business sees booking in
  // dashboard" needs a real query to back it — nothing named in task 2
  // returns a business's bookings.
  getServiceBookings: protectedProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (ctx.session.user.role !== 'admin' && business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN' });

      return ctx.db
        .select({
          id: serviceBookings.id,
          serviceId: serviceBookings.serviceId,
          serviceName: services.name,
          memberName: members.name,
          bookingDate: serviceBookings.bookingDate,
          startTime: serviceBookings.startTime,
          endTime: serviceBookings.endTime,
          status: serviceBookings.status,
          bookingConfirmationNumber: serviceBookings.bookingConfirmationNumber,
          customerNotes: serviceBookings.customerNotes,
          appointmentNotes: serviceBookings.appointmentNotes,
          createdAt: serviceBookings.createdAt,
        })
        .from(serviceBookings)
        .innerJoin(services, eq(services.id, serviceBookings.serviceId))
        .innerJoin(members, eq(members.id, serviceBookings.memberId))
        .where(eq(services.businessId, input.businessId))
        .orderBy(desc(serviceBookings.bookingDate), desc(serviceBookings.startTime));
    }),
  // Business Directory Phase 2.3 — `updateBookingStatus` (Business
  // Directory Phase 2.2) removed from here: it let a caller flip a
  // booking to `confirmed`/`completed` without ever sending the
  // notification the new `booking.confirmBooking`/`completeBooking`/
  // `cancelBooking` mutations now always send, which would have left
  // two different ways to reach the same status with different side
  // effects. See BLOCKERS.md.

  // SEO Phase 4.2 -- "business.connectGoogleMyBusiness," reconciled to
  // `businesses.connectGoogleMyBusiness` (the real router namespace,
  // same fix every prior phase's own literal "business.X" brief
  // wording has needed). Returns a typed `{configured:false}` result
  // (never a thrown error) whenever GOOGLE_BUSINESS_PROFILE_ENABLED is
  // unset -- true in every real environment right now -- so the UI can
  // show a real "not available yet" state instead of a button that
  // would 500 if clicked. See BLOCKERS.md and src/lib/
  // google-business-profile.ts's own reconciliation for why this can't
  // just check GOOGLE_CLIENT_ID's presence instead.
  connectGoogleMyBusiness: protectedProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .mutation(async ({ ctx, input }): Promise<{ configured: false } | { configured: true; redirectUrl: string }> => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      if (!isGmbEnabled()) return { configured: false };

      // Unreachable in every real environment right now (see above) --
      // left as a real, correct OAuth-initiation URL build (not a
      // stub), genuinely ready to redirect an owner through Google's
      // real consent screen the moment this is actually enabled.
      const { url } = buildGmbAuthorizationUrl(input.businessId);
      return { configured: true, redirectUrl: url };
    }),

  // Unbriefed but necessary (same "the brief names 2 procedures but a
  // real UI needs a couple more" precedent every prior phase has
  // followed) -- the integrations page's connection-status card needs
  // a getter distinct from `getVerificationStatus`/`getAbout`'s own
  // shape. Owner-only (not public) -- unlike `getVerificationStatus`,
  // a GMB connection's sync status/timestamps aren't public-facing
  // directory content, they're the owner's own integration-settings
  // state.
  getGmbConnectionStatus: protectedProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      const [profile] = await ctx.db
        .select({
          syncStatus: businessGoogleProfile.syncStatus,
          connectedAt: businessGoogleProfile.connectedAt,
          lastSyncedAt: businessGoogleProfile.lastSyncedAt,
          lastSyncError: businessGoogleProfile.lastSyncError,
          gmbLocationId: businessGoogleProfile.gmbLocationId,
        })
        .from(businessGoogleProfile)
        .where(eq(businessGoogleProfile.businessId, input.businessId))
        .limit(1);

      return {
        configured: isGmbEnabled(),
        syncStatus: profile?.syncStatus ?? ('not_connected' as const),
        connectedAt: profile?.connectedAt ?? null,
        lastSyncedAt: profile?.lastSyncedAt ?? null,
        lastSyncError: profile?.lastSyncError ?? null,
        gmbLocationId: profile?.gmbLocationId ?? null,
      };
    }),

  // SEO Phase 4.2 -- "business.syncToGoogleMyBusiness." A manual
  // "Sync now" action for the integrations page, calling the exact same
  // `performGmbSync` the BullMQ worker calls (gmb-sync-worker.ts) --
  // never two copies of the sync logic. No-op returning
  // `{synced:false, reason:'not_configured'}` in every real environment
  // right now (see performGmbSync's own first branch).
  syncToGoogleMyBusiness: protectedProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      return performGmbSync(input.businessId);
    }),

  // Unbriefed but necessary -- a connect flow with no way to disconnect
  // isn't a real settings feature. Hard-deletes the row rather than
  // just flipping `syncStatus` back to 'not_connected' -- an owner
  // disconnecting means "forget this connection entirely," and leaving
  // a stale (now-revoked, from Google's side) encrypted token pair on
  // file serves no purpose once disconnected.
  disconnectGoogleMyBusiness: protectedProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });

      await ctx.db.delete(businessGoogleProfile).where(eq(businessGoogleProfile.businessId, input.businessId));
      return { disconnected: true };
    }),

  // Advanced Business Directory Listing Page -- task's own "Save to
  // favorites" card action + "Saved businesses" list. Toggle rather
  // than separate add/remove mutations, same shape as
  // members.endorseSkill's own "call again to undo" convention --
  // simplest possible client contract (one button, one handler).
  toggleFavorite: protectedProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db
        .select({ id: businessFavorites.id })
        .from(businessFavorites)
        .where(and(eq(businessFavorites.userId, ctx.userId), eq(businessFavorites.businessId, input.businessId)))
        .limit(1);

      if (existing) {
        await ctx.db.delete(businessFavorites).where(eq(businessFavorites.id, existing.id));
        return { favorited: false };
      }

      await ctx.db.insert(businessFavorites).values({ userId: ctx.userId, businessId: input.businessId });
      return { favorited: true };
    }),

  getMyFavoriteIds: protectedProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.select({ businessId: businessFavorites.businessId }).from(businessFavorites).where(eq(businessFavorites.userId, ctx.userId));
    return rows.map((r) => r.businessId);
  }),

  // Task's own "Saved businesses" list -- same rich-card shape
  // search.advancedSearch's own `items` returns (badges/hours/amenities
  // etc.), so the saved-list page can reuse the exact same BusinessCard
  // component rather than a second, thinner one.
  getMyFavorites: protectedProcedure.query(async ({ ctx }) => {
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

    const rows = await ctx.db
      .select({
        favoritedAt: businessFavorites.createdAt,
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
        amenities: businesses.amenities,
        structuredHours: businesses.structuredHours,
        businessHours: businesses.businessHours,
        views: businesses.views,
        latitude: businesses.latitude,
        longitude: businesses.longitude,
        createdAt: businesses.createdAt,
        avgRating: reviewAgg.avgRating,
        reviewCount: sql<number>`coalesce(${reviewAgg.total}, 0)`,
      })
      .from(businessFavorites)
      .innerJoin(businesses, eq(businesses.id, businessFavorites.businessId))
      .leftJoin(reviewAgg, eq(reviewAgg.businessId, businesses.id))
      .where(eq(businessFavorites.userId, ctx.userId))
      .orderBy(desc(businessFavorites.createdAt));

    return rows.map((r) => ({
      ...r,
      avgRating: r.avgRating != null ? Number(r.avgRating) : null,
      reviewCount: Number(r.reviewCount),
    }));
  }),
});
