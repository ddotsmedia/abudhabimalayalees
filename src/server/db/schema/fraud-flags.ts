import { pgTable, uuid, integer, boolean, text, timestamp, unique, index } from 'drizzle-orm/pg-core';
import { classifieds } from './classifieds';
import { fraudFlagTypeEnum } from './enums';

// Classifieds Phase 9.3 — one row per (listing, flag_type): a listing
// can trigger more than one rule at once (e.g. a new seller posting a
// high-priced item that also contains scam keywords), so this is not
// one aggregate row per listing. `riskScore` is this specific flag's
// own point contribution (task 2's literal +30/+40/+20/+15) — a
// listing's displayed "Risk Score" (task 3) is the sum of its rows,
// capped at 100, computed on read rather than denormalized here (see
// src/lib/fraud-detection.ts). UNIQUE on (listingId, flagType) so a
// re-triggering rule (most relevantly 'too_many_edits', which can fire
// again on a later edit) upserts instead of accumulating duplicate rows
// for the same rule.
export const fraudFlags = pgTable(
  'fraud_flags',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    listingId: uuid('listing_id')
      .notNull()
      .references(() => classifieds.id, { onDelete: 'cascade' }),
    flagType: fraudFlagTypeEnum('flag_type').notNull(),
    riskScore: integer('risk_score').notNull(),
    flaggedAt: timestamp('flagged_at').notNull().defaultNow(),
    manualReviewNeeded: boolean('manual_review_needed').notNull().default(false),
    adminNotes: text('admin_notes'),
  },
  (table) => [unique('fraud_flags_listing_type_unique').on(table.listingId, table.flagType)]
);

// Classifieds Phase 9.3 — unbriefed but necessary: task 2b's
// "duplicate_photos" rule ("photo used in other listings") has no real
// signal to check against otherwise. Uploaded photos are renamed to
// random UUID storage keys before this schema ever sees them (see
// Classifieds Phase 7's own BLOCKERS.md note), so two uploads of the
// same physical image never share a URL — only a content hash, computed
// once at upload time and indexed here, can catch a genuine re-upload.
// Purely an internal fraud-detection index, never exposed to a user
// directly.
export const photoHashes = pgTable(
  'photo_hashes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    hash: text('hash').notNull(),
    listingId: uuid('listing_id')
      .notNull()
      .references(() => classifieds.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [index('photo_hashes_hash_idx').on(table.hash)]
);
