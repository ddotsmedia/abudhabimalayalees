import { pgTable, uuid, varchar, text, timestamp, integer, boolean, doublePrecision, jsonb, index } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { businessCategories } from './business-categories';
import {
  businessCategoryEnum,
  businessStatusEnum,
  businessTypeEnum,
  businessVerificationStatusEnum,
  businessVerificationLevelEnum,
  priceTierEnum,
  type SupplierType,
} from './enums';

// Business Directory Phase 1.3 — not a real Postgres enum (these live
// inside the `review_badges` jsonb array below, not their own column),
// so a plain TS union is enough, same "colocate a small type with the
// jsonb column it types" pattern as document-vault.ts's own
// `VaultAccessLogEntry`.
export const REVIEW_BADGE_TYPE_VALUES = ['top_rated', 'most_reviewed', 'rising_star'] as const;
export type ReviewBadgeType = (typeof REVIEW_BADGE_TYPE_VALUES)[number];
export type ReviewBadge = { type: ReviewBadgeType; achievedAt: string };

// Business Directory Phase 9.3 -- bulk ordering support/tags. Not a
// real Postgres enum/table -- these values live inside the
// `bulk_order_discount_tiers` jsonb array below, not their own column
// or row, same "colocate a small type with the jsonb column it types"
// pattern as `ReviewBadge` right above. `discountPercent` is a plain
// numeric percent (e.g. 5, not 0.05 or "5%") -- the brief's own worked
// example ("100+ = 5%, 500+ = 10%") writes round numbers; storing the
// bare number and formatting the `%` only at display time avoids
// baking a display format into stored data.
export type BulkOrderTier = { qty: number; discountPercent: number };

// Business Registration Steps 3-4 — colocated with `holidayHours` below,
// same pattern as `ReviewBadge`/`BulkOrderTier` above. `closed: true`
// means "don't fall back to structuredHours on this date at all";
// `closed: false` with `open`/`close` set means "different hours than
// usual on this date" (e.g. shortened Ramadan/holiday hours).
export type HolidayHoursEntry = { date: string; label?: string; closed: boolean; open?: string; close?: string };

// Business Registration Steps 5-7 — Step 7's own literal 5-checkbox
// legal agreement, colocated the same way as `HolidayHoursEntry` right
// above. Stored as one jsonb object (not 5 separate boolean columns) —
// these 5 checkboxes are only ever read/written together as a single
// "did the owner complete Step 7" event, never queried individually
// (no filter/report anywhere needs "businesses that accepted the
// privacy policy but not ToS"), so one column is simpler than five
// while still keeping each individual consent's own true/false
// auditable. `acceptedAt` is the real timestamp this was submitted —
// `businesses.registrationCompletedAt` (see below) mirrors it at the
// table level so "is this business's registration complete" is a plain
// indexed-free column check, not a jsonb reach-in.
export type LegalAgreements = {
  accurateInfo: boolean;
  termsOfService: boolean;
  privacyPolicy: boolean;
  documentVerification: boolean;
  communicationConsent: boolean;
  acceptedAt: string;
};

// Community business directory — distinct from `ads` (paid banner/campaign
// listings for the /advertise page). Genuinely new domain, not a reuse of
// an existing table — see BLOCKERS.md Phase 4 task 1 for the analysis.
//
// `area` is free text, not the Phase 3 `uaeAreaEnum` — the legacy
// Business.js model stores it as free text ("e.g. Mussafah, Khalifa City")
// and real legacy data doesn't consistently match the members enum's
// spelling (e.g. "Mussafah" vs the member enum's "Musaffah"). Forcing it
// into a closed enum here would lose fidelity to the source data.
export const businesses = pgTable(
  'businesses',
  {
  id: uuid('id').primaryKey().defaultRandom(),
  ownerId: text('owner_id').references(() => user.id, { onDelete: 'set null' }),
  name: varchar('name', { length: 200 }).notNull(),
  category: businessCategoryEnum('category').notNull().default('other'),
  // Advanced Business Registration Form — Step 1's legal/structural
  // type (see BUSINESS_TYPE_VALUES's own comment for why this is a
  // separate axis from `category` above, not a replacement for it).
  businessType: businessTypeEnum('business_type'),
  // Advanced Business Registration Form, round 2 — the new hierarchical
  // (Level 1/2/3) category tree's own leaf selection (see
  // business-categories.ts's own header comment for why this is a new
  // column rather than replacing `category` above). Nullable and
  // `onDelete: 'set null'` (never 'cascade' or 'restrict') — every
  // business registered before this phase, and any registered without
  // ever drilling into a leaf node, has none; a real business row must
  // never be deleted just because an admin reorganizes the category
  // tree. `category` (the flat legacy enum) stays required and is
  // auto-derived from whichever tree branch is picked (see
  // `mapCategoryTreeToLegacy` in businesses.ts) — every existing reader
  // of `category` (list/filter/search/CATEGORY_LABELS) is completely
  // unaffected by this column's existence.
  categoryId: uuid('category_id').references(() => businessCategories.id, { onDelete: 'set null' }),
  description: text('description'),
  // PWA & Rich Text Phase 3 — sanitized (isomorphic-dompurify, tight
  // allowlist matching TipTap's own configured extensions) HTML from
  // the new RichTextEditor, additive alongside the existing plain
  // `description` above (never dropped/renamed — see BLOCKERS.md).
  // `description` itself keeps being kept in sync as the HTML-stripped
  // plain-text mirror on every write through the rich editor, so
  // search (`ilike`/`websearch_to_tsquery` filters on `description`)
  // and `buildLocalBusinessSchema`'s JSON-LD (schema.org requires a
  // plain-text `description`, never markup) both keep working
  // unchanged with zero other files touched — this is what the task's
  // own "*_text companion column" requirement collapses to here rather
  // than a third, redundant column duplicating what `description`
  // already is.
  descriptionHtml: text('description_html'),
  logoUrl: text('logo_url'),
  // SEO Phase 5.2 -- required alt text whenever a NEW logo is uploaded via
  // the owner-facing businesses.uploadLogo mutation (same conditional-
  // required pattern as members.photoAltText); nullable here since every
  // admin-set logoUrl before this phase has no alt text at all.
  logoAltText: text('logo_alt_text'),
  phone: varchar('phone', { length: 40 }),
  // Business Directory Phase 11.2 -- task 1's own "phone (primary +
  // alternate), email (primary + alternate)... WeChat (optional),
  // postal address." `whatsapp`/`phone`/`email`/`website`/`address`
  // above already cover the primary contact fields (WhatsApp was
  // already "integrated" per that task's own parenthetical -- see
  // every existing `wa.me/<phone>` link elsewhere in this app); these
  // four are the genuinely new ones. `postalAddress` is deliberately
  // separate from the existing `address` column above -- a UAE
  // business's mailing/PO Box address commonly differs from its real
  // street/map address, and `address` already backs the map-embed use
  // case this phase's own task 3 needs, so overloading it would lose
  // that distinction. All nullable: every business that existed before
  // this phase has none of these.
  alternatePhone: varchar('alternate_phone', { length: 40 }),
  whatsapp: varchar('whatsapp', { length: 40 }),
  email: varchar('email', { length: 120 }),
  alternateEmail: varchar('alternate_email', { length: 120 }),
  wechatId: varchar('wechat_id', { length: 100 }),
  website: varchar('website', { length: 200 }),
  // SEO Phase 7.7 — a plain, owner-typed Google Maps/Business Profile
  // URL. Deliberately NOT the same thing as `business_google_profile`
  // (SEO Phase 4.2's OAuth-based programmatic sync table) — this needs
  // zero Google API access, just the owner pasting their own real
  // listing link (e.g. from sharing their pin in the Google Maps app).
  // Nullable: every business before this phase has none. Validated at
  // write time (`businesses.updateMyBusiness`) to actually look like a
  // Google Maps/Business Profile URL, not any arbitrary link. Powers
  // the public "View on Google Maps" button + QR code
  // (ContactCard) and is the preferred source `resolveGmbLink`
  // (src/lib/citation-tracker.ts) falls back from when generating a
  // best-effort search link instead.
  gmbUrl: varchar('gmb_url', { length: 500 }),
  area: varchar('area', { length: 120 }),
  address: text('address'),
  postalAddress: text('postal_address'),
  // Registration Phase 7.2 — populated from a Google Places "Place
  // Details" lookup when the owner selects an autocomplete suggestion
  // for `area` (see geo.ts's own two-call autocomplete-then-details
  // flow); null for every business registered before this phase, and
  // for anyone who typed a plain address without picking a suggestion
  // (the graceful text-input fallback never has coordinates to offer).
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  emirate: varchar('emirate', { length: 60 }).notNull().default('Abu Dhabi'),
  isFeatured: boolean('is_featured').notNull().default(false),
  status: businessStatusEnum('status').notNull().default('published'),
  views: integer('views').notNull().default(0),
  // Advanced Business Directory Listing Page, deferred-items follow-up —
  // the 'trending' sort/`isTrending` badge previously fell back to
  // lifetime `views` (a disclosed proxy, see search.ts's own prior
  // comment) because nothing recorded *when* a view happened. Recomputed
  // hourly by src/server/jobs/trending-score-worker.ts from
  // `business_view_snapshots` below — a real trailing-24h "views gained"
  // delta, never written by any user-facing mutation. Defaults to 0 for
  // every existing row until the first cron run.
  trendingScore: doublePrecision('trending_score').notNull().default(0),
  // Registration Phase 4.2 — admin-driven verification workflow.
  // Defaults to 'unverified' for the column itself (safe for every
  // pre-existing row, including admin-seeded placeholders that never
  // went through self-service registration); `registerBusiness`
  // (Phase 3.1) explicitly overrides this to 'pending' at insert time,
  // same "column default vs. app-level override" split this table
  // already uses for `status` itself. `verifiedByAdminId` has no FK —
  // it's an audit trail of who decided, not a relationship the app
  // queries through, and an admin account being deleted shouldn't
  // cascade-delete or null out the historical record of their decision.
  verificationStatus: businessVerificationStatusEnum('verification_status').notNull().default('unverified'),
  verificationNotes: text('verification_notes'),
  verifiedAt: timestamp('verified_at'),
  verifiedByAdminId: text('verified_by_admin_id'),
  // SEO Phase 7.7 — distinct from the live-computed, never-persisted
  // NAP audit (SEO Phase 4.1's `admin.getNapAudit`/`businesses.
  // checkNAPConsistency` — both recompute phone-format/address-
  // completeness/duplicate-name flags fresh on every call, on purpose,
  // since NAP correctness can drift the moment a business edits its own
  // address). This is the separate, real thing an admin needs that a
  // live audit can't provide: a record of "an admin looked at this
  // business's NAP data and confirmed it's accurate," set only by
  // `admin.markNapVerified`. Never auto-cleared — a later owner edit
  // that reintroduces a real issue is caught by the live audit again
  // (which doesn't read this column at all), not by this timestamp
  // silently going stale; same disclosed manual-only posture as every
  // status in `business_citations` below.
  napVerifiedAt: timestamp('nap_verified_at'),
  // Business Directory Phase 8.1 — trust-tier badges (Yellow Pages-style
  // "Verified Supplier"), layered on top of the approve/reject workflow
  // above rather than replacing it. Reuses this table's own
  // `verifiedByAdminId`/`verificationNotes` (no duplicate columns — the
  // task 1 brief's own "verified_by_admin_id" already exists here) and
  // Registration Phase 3.1's `businessDocuments` table (no new documents
  // array — the brief's own "verification_documents array" is exactly
  // what that table already models). `verificationLevel` is indexed —
  // both the new directory filter and the ranking sort in `list` need
  // it. See src/lib/verification-level.ts and BLOCKERS.md.
  verificationLevel: businessVerificationLevelEnum('verification_level').notNull().default('unverified'),
  // Bumped every time recomputeVerificationLevel runs, independent of
  // whether the tier actually changed — task 1's own literal
  // "verification_checked_at" column.
  verificationCheckedAt: timestamp('verification_checked_at'),
  // Premium tier's own distinguishing signal ("business address
  // verified via site visit or ID check") — no existing column or
  // table anywhere in this codebase covers this; admin-set only, via
  // the new admin.setAddressVerification, never by the owner
  // themselves. Unbriefed but necessary prerequisite — see BLOCKERS.md.
  addressVerifiedAt: timestamp('address_verified_at'),
  // Registration Phase 4.3 — free text, same modeling choice as `area`
  // above (real-world hours don't fit a closed enum, and this schema
  // has no multi-location concept at all — one `businesses` row is one
  // location — so "for all locations" in the compliance-audit brief
  // just means this one field). Added specifically so the
  // `business_hours` compliance check has real data to check against;
  // nothing else in this phase's brief needed it. See BLOCKERS.md.
  businessHours: text('business_hours'),
  // Advanced Business Directory Listing Page — task's own "Opening hours
  // status: Open now / Closes 11:00 PM" needs real per-day open/close
  // times, which `businessHours` (free text, Registration Phase 4.3
  // above) structurally can't provide "is open right now" from. Additive,
  // optional per-day array (empty/absent = closed that day) — the free-
  // text field stays as the fallback display for every business that
  // hasn't set this yet (which, at ship time, is all of them; see
  // BLOCKERS.md). `open`/`close` are "HH:mm" 24h strings.
  structuredHours: jsonb('structured_hours').$type<Partial<Record<'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun', { open: string; close: string }[]>>>(),
  // Business Registration Steps 3-4 — per-date overrides on top of
  // `structuredHours` above (a specific public holiday closed, or open
  // shorter hours on a specific date), which has no date-specific concept
  // at all. A plain jsonb array rather than its own table — same "small,
  // owner-editable, no independent identity" reasoning as `amenities`/
  // `companyValues` on this same table. `date` is an ISO "YYYY-MM-DD"
  // string (no time/timezone component — this is a whole-day override).
  holidayHours: jsonb('holiday_hours').$type<HolidayHoursEntry[]>().notNull().default([]),
  // Task's own faceted "Amenities (WiFi, Parking, Delivery, Dine-in,
  // Takeout, Outdoor seating, Alcohol)" filter — no such data exists
  // anywhere in this schema. A plain string array (validated against
  // `AMENITY_VALUES`, src/lib/business-amenities.ts) rather than a new
  // enum/junction table: this is a small, fixed, display-only checklist,
  // not a normalized many-to-many relationship anything else joins
  // against. Empty/absent for every existing business until an owner
  // sets it via business settings.
  amenities: jsonb('amenities').$type<string[]>(),
  // Registration Phase 6.2 — hero banner on /business-directory/[id],
  // same shape/fallback as members.coverImageUrl above.
  coverImageUrl: text('cover_image_url'),
  gallery: jsonb('gallery').$type<string[]>(),
  coverImageAttribution: text('cover_image_attribution'),
  // Registration Phase 6.3 — intro video on /business-directory/[id].
  // `videoUrl` is a plain storage path (not encrypted, not gated by any
  // visibility tier — same "identity-level, public" treatment as
  // `coverImageUrl`). One video per business (not a table of many),
  // same modeling choice as `coverImageUrl` — this schema has no
  // multi-media-item concept anywhere yet.
  videoUrl: text('video_url'),
  videoTitle: text('video_title'),
  videoDescription: text('video_description'),
  // Optimization Phase 2 task 4 — a client-captured first-frame JPEG
  // (no ffmpeg on this VPS for a real server-side extraction, same
  // disclosed gap as the video duration check above), served as the
  // <video poster>. Nullable: every video saved before this phase has
  // none, and a client whose canvas capture fails still saves the video
  // without one rather than blocking the whole upload.
  videoThumbnailUrl: text('video_thumbnail_url'),
  // Business Directory Phase 1.3 — computed nightly (src/server/jobs/
  // review-badges.ts) from `business_reviews`, never written directly
  // by any user-facing mutation. `achievedAt` is preserved across
  // nightly re-runs for a badge that's still held (only reset when a
  // badge is newly (re-)gained after having been dropped) — task 5's
  // "recompute nightly, remove if criteria no longer met" means this
  // array can shrink as well as grow on any given run.
  reviewBadges: jsonb('review_badges').$type<ReviewBadge[]>().notNull().default([]),
  // Business Directory Phase 9.3 -- bulk ordering support/tags. Task 1's
  // own literal three columns. `bulkOrderMinQuantity` is the minimum
  // order size to qualify for bulk pricing at all -- a distinct concept
  // from any individual tier's own `qty` threshold inside
  // `bulkOrderDiscountTiers` below (a business could, for example,
  // require a 50-unit minimum order before bulk pricing applies at all,
  // with tiers only kicking in at 100/500). Nullable: most businesses
  // never set this and it's meaningless while `bulkOrderCapable` is
  // false. Disabling `bulkOrderCapable` deliberately does NOT clear
  // `bulkOrderMinQuantity`/`bulkOrderDiscountTiers` -- a business
  // re-enabling later shouldn't have to retype its tiers; all UI/badge
  // display gates on `bulkOrderCapable` being true, not on the tiers
  // array being non-empty. See BLOCKERS.md.
  bulkOrderCapable: boolean('bulk_order_capable').notNull().default(false),
  bulkOrderMinQuantity: integer('bulk_order_min_quantity'),
  bulkOrderDiscountTiers: jsonb('bulk_order_discount_tiers').$type<BulkOrderTier[]>().notNull().default([]),
  // Business Directory Phase 8.2 — supplier types/tags (Distributor,
  // Wholesaler, Manufacturer, Retailer, etc.), task 1's own literal
  // "supplier_types JSONB array (multi-select enum)." Plain jsonb array
  // of SUPPLIER_TYPE_VALUES strings (see enums.ts), not a real Postgres
  // enum column — same modeling choice this table already made for
  // `reviewBadges` right above. Owner-set via `businesses.setSupplierTypes`,
  // which always replaces the full set rather than appending.
  supplierTypes: jsonb('supplier_types').$type<SupplierType[]>().notNull().default([]),
  // Business Directory Phase 8.3 -- credentials summary. Neither of
  // these existed anywhere on this table before this phase (confirmed
  // via a full-schema grep). Both nullable: no pre-existing row has a
  // real value, and employeeCount is explicitly optional per this
  // phase's own brief ("if provided") -- the credentials-summary
  // reader treats a null here as "omit this credential," never as 0.
  // Owner-editable via businesses.updateMyBusiness, same per-business
  // settings card as businessHours. "Years in business" is
  // deliberately NOT its own stored column -- it's derived from
  // foundedYear at read time (currentYear - foundedYear) in
  // getCredentialsSummary and in list's own row consumer, so it never
  // drifts out of sync across a year boundary the way a stored value
  // would. See BLOCKERS.md.
  foundedYear: integer('founded_year'),
  employeeCount: integer('employee_count'),
  // Business Directory Phase 11.1 -- rich "About" company profile,
  // genuinely distinct from the existing short `description` above
  // (shown right in the profile-card hero, a one-liner) -- this is a
  // longer-form narrative section of its own (task 3's "About" tab).
  // All nullable: every business that existed before this phase has
  // none of this content, and an owner filling in only some of these
  // fields (e.g. mission but not a founding history) is a normal,
  // valid partial state, not an error. `companyValues` mirrors the
  // jsonb-array-of-strings shape this table already uses for
  // `supplierTypes`/`reviewBadges` rather than a separate join table
  // -- a handful of short value tags, not a real relational concept.
  companyDescription: text('company_description'),
  companyMission: text('company_mission'),
  companyVision: text('company_vision'),
  companyValues: jsonb('company_values').$type<string[]>().notNull().default([]),
  aboutHistory: text('about_history'),
  // Business Registration Steps 5-7 — Step 6's "Services/Products
  // Offered... multi-select tags... custom tags allowed, max 20."
  // Deliberately NOT the existing `services` table (Business Directory
  // Phase 2.1) — that's a full priced product/service catalog
  // (name/price/duration/category), owner-managed on its own dedicated
  // page (`business-services-manager.tsx`, not this settings-card
  // stack). This is the lighter, purely descriptive specialization/
  // capability tag list shown on the business's own profile card (e.g.
  // "Italian," "Delivery," "Catering," "Halal") — same jsonb-array-of-
  // strings shape this table already uses for `supplierTypes`/
  // `companyValues` rather than a join table, for the same "small,
  // owner-editable, no independent identity" reasoning. Max 20 enforced
  // in `updateMyBusiness`'s own zod schema, not here.
  specializationTags: jsonb('specialization_tags').$type<string[]>().notNull().default([]),
  // Step 6 "Price Range: radio buttons, Budget($)/Mid($$)/Upscale($$$)/
  // Luxury($$$$)." See `priceTierEnum`'s own comment (enums.ts) for why
  // this is distinct from the existing computed `getPriceRange`.
  // Nullable — most businesses registered before this phase, and any
  // owner who simply never sets one, have no declared tier.
  priceTier: priceTierEnum('price_tier'),
  // Step 6 "Service Areas (Delivery Businesses)... multi-select covered
  // areas or custom radius." Both kept (an owner can set either, both,
  // or neither) — a delivery business might describe its coverage as a
  // named-area list ("Khalifa City, Mussafah") or a plain radius from
  // its own registered location, and the brief itself offers both as
  // alternatives rather than picking one. Free-text tags, not a closed
  // enum — same "real-world variety over a closed enum" reasoning as
  // `area`/`businessHours` on this same table (a business's coverage
  // area doesn't reliably map to `UAE_AREA_VALUES`, which is itself
  // scoped to members' Abu-Dhabi-emirate sub-areas only, not every
  // emirate a business can be based in).
  serviceAreas: jsonb('service_areas').$type<string[]>().notNull().default([]),
  serviceRadiusKm: integer('service_radius_km'),
  // Step 7 "Legal Agreement" — see `LegalAgreements`'s own comment
  // above for why this is one jsonb object. Null until the owner
  // actually completes Step 7 once.
  legalAgreements: jsonb('legal_agreements').$type<LegalAgreements>(),
  // Step 7's own "Complete Registration" submit event, set at the same
  // moment as `legalAgreements` by `acceptLegalAgreements` — a plain
  // timestamp column (not derived from `legalAgreements.acceptedAt` at
  // read time) so "has this business finished the full registration
  // flow" is a trivial `is not null` check for the success-screen logic
  // and any future admin reporting, independent of the jsonb column's
  // own shape ever changing. Distinct from `status` (draft/published,
  // Registration Phase 1's own admin-approval axis) — a business can be
  // `published` (admin-approved) while its owner never finished the
  // newer Steps 5-7 flow at all (every business registered before this
  // phase is in exactly that state), and conversely nothing about
  // finishing Steps 5-7 changes `status`.
  registrationCompletedAt: timestamp('registration_completed_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    // Optimization Phase 1 — task 3's "businesses(category, area,
    // verification_status)". Note `area` is free-text and searched via
    // `ilike('%term%')` (leading wildcard) in a couple of places — a
    // plain btree index here helps exact-match/sort but not that
    // wildcard search; a real fix would be a pg_trgm GIN index, which
    // means enabling a Postgres extension (shared-infra change, needs
    // sign-off, not done in this pass). See BLOCKERS.md.
    index('businesses_category_idx').on(table.category),
    index('businesses_area_idx').on(table.area),
    // SEO Phase 7.9 -- the composite this app's own real query shape
    // actually needs: `businesses.list` (and ~15 other read sites across
    // admin/discovery/comparison/search/pages/featured routers) filter
    // `eq(businesses.status, 'published')` as an unconditional base
    // condition, then optionally AND it with `category` -- but no index
    // on `status` existed at all before this phase (only the single-
    // column `category`/`area`/`verification_status` ones above). A
    // brief literally asking for `businesses(is_active, updated_at)`
    // doesn't match this schema (`status` is the real enum column, no
    // `is_active` exists, and no read query sorts by `updated_at` --
    // `list`'s real ORDER BY is `isFeatured, verificationLevelWeight,
    // name`). Leading column `status` also serves every status-only
    // query above via the composite's own leftmost-prefix, so a
    // separate single-column `status` index would have been redundant.
    index('businesses_status_category_idx').on(table.status, table.category),
    // Business Directory Phase 10.1 -- the new emirate selector's
    // `list`/`searchByLocation` filters and `getAreasByEmirate` all key
    // off this column (via a case-insensitive `ilike` match, same
    // reasoning `businesses_area_idx` right above already documents for
    // its own free-text column -- a plain btree still helps the
    // no-wildcard exact-match case `ilike(businesses.emirate, input.emirate)`
    // produces, even though it wouldn't accelerate a leading-wildcard
    // search).
    index('businesses_emirate_idx').on(table.emirate),
    index('businesses_verification_status_idx').on(table.verificationStatus),
    // Business Directory Phase 8.1 — the directory filter and the
    // `list` ranking sort both key off this column.
    index('businesses_verification_level_idx').on(table.verificationLevel),
    // Advanced Business Directory Listing Page, deferred-items follow-up
    // — the 'trending' sort now orders by this column first.
    index('businesses_trending_score_idx').on(table.trendingScore),
    // Business Directory Phase 8.2 — `list`'s own `supplierTypes` filter
    // and `getSuppliersByType` both use a jsonb `@>` containment query
    // against the new column above. No dedicated index (a plain btree
    // wouldn't accelerate a jsonb containment query anyway, and a GIN
    // index is a bigger infra decision than this phase's own scope,
    // same posture as the existing `reviewBadges` containment filter
    // above, which also has no dedicated index).
  ]
);
