import { pgTable, uuid, varchar, text, timestamp, pgEnum, index, unique } from 'drizzle-orm/pg-core';
import { businesses } from './businesses';

// SEO Phase 7.7 — citation tracking, a genuinely new domain (checked
// every existing table before writing this; nothing in this schema
// tracks third-party directory listings at all). Rows are created
// lazily, one per (business, directory) pair the owner/admin has
// actually touched — NOT pre-seeded for every real directory in
// `src/lib/citation-tracker.ts` x every business row. `seo.
// getCitationStatus` left-joins this table against the static
// directory list and defaults any directory with no row here to
// 'not_submitted' — same "live-compute, persist only real overrides"
// posture SEO Phase 4.1's `admin.getNapAudit` already established for
// NAP, extended here because citation status (unlike NAP format
// validity) genuinely CAN'T be recomputed from nothing — there is no
// column anywhere that says "has this business been submitted to
// Yelp," so persistence is required, not a stylistic choice.
export const CITATION_STATUS_VALUES = ['not_submitted', 'submitted', 'listed', 'verified', 'needs_update'] as const;
export type CitationStatus = (typeof CITATION_STATUS_VALUES)[number];
export const citationStatusEnum = pgEnum('citation_status', CITATION_STATUS_VALUES);

// This app has no infrastructure to actually scrape/verify a
// third-party directory listing (no API keys, no scraper, same
// disclosed-gap posture as SEO Phase 4.2's own GMB OAuth honesty about
// GOOGLE_BUSINESS_PROFILE_ENABLED) — every status here is a plain
// owner/admin-reported toggle, never machine-verified. `directoryKey`
// matches a key in CITATION_DIRECTORIES (src/lib/citation-tracker.ts)
// — not a FK to a table, since the directory list is a static, code-
// defined catalog, not DB-managed data (same modeling choice this
// project already makes for e.g. AMENITY_VALUES/SUPPLIER_TYPE_VALUES).
export const businessCitations = pgTable(
  'business_citations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    directoryKey: varchar('directory_key', { length: 60 }).notNull(),
    status: citationStatusEnum('status').notNull().default('not_submitted'),
    // Owner/admin's own real listing URL on that directory once
    // created (e.g. their actual Yelp page) — distinct from
    // `businesses.gmbUrl` (Google Maps specifically, surfaced
    // prominently on the public profile) — this is the general per-
    // directory equivalent, admin/owner-entered, never fabricated.
    listingUrl: text('listing_url'),
    submittedAt: timestamp('submitted_at'),
    lastVerifiedAt: timestamp('last_verified_at'),
    notes: text('notes'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    index('business_citations_business_id_idx').on(table.businessId),
    // One status row per (business, directory) — upserted, never
    // duplicated.
    unique('business_citations_business_directory_unique').on(table.businessId, table.directoryKey),
  ]
);
