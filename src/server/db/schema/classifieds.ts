import { pgTable, uuid, varchar, text, integer, boolean, timestamp, index } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { classifiedCategoryEnum, classifiedConditionEnum, classifiedStatusEnum, uaeAreaEnum } from './enums';

// Community classifieds board — no legacy data exists (old MongoDB was
// permanently deleted before this feature was built, confirmed with the
// user directly), genuinely new additive table. See BLOCKERS.md.
//
// `uaeArea` uses the closed `uaeAreaEnum` (same as `members`), not free
// text like `businesses`/`jobs` — those two went free-text specifically
// to preserve legacy data that didn't cleanly map onto the enum's
// spelling; there's no legacy data here to lose fidelity on, and a closed
// enum makes the area filter on /classifieds actually reliable. Required
// (not nullable) for the same reason — an unfilterable listing undercuts
// the area-filter requirement outright. See BLOCKERS.md.
//
// `contactPhone` is the single "contact_method" field from the brief —
// required, gated behind sign-in via the same contactInfoVisible pattern
// as members/businesses/jobs (see the router's `toDetail`), not stored
// separately as a visibility flag.
//
// `expiresAt` is always server-computed (posting date + 30 days), not
// user-editable — see BLOCKERS.md for why 30 days and why it's not an
// optional input like jobs.expiresAt is.
export const classifieds = pgTable(
  'classifieds',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    posterId: text('poster_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 200 }).notNull(),
    category: classifiedCategoryEnum('category').notNull().default('other'),
    price: integer('price'),
    description: text('description').notNull(),
    uaeArea: uaeAreaEnum('uae_area').notNull(),
    condition: classifiedConditionEnum('condition').notNull().default('used'),
    photoUrls: text('photo_urls').array(),
    // SEO Phase 5.2 -- index-aligned with photoUrls (photoAltTexts[i] is
    // photoUrls[i]'s alt text), not a child table -- additive, and every
    // other per-photo-array need in this codebase (photoUrls itself) is
    // already a bare Postgres array on this same row, not a table. Nullable
    // since every listing posted before this phase has no alt text at all;
    // `create` requires one per photo going forward (see classifieds.ts).
    photoAltTexts: text('photo_alt_texts').array(),
    // Classifieds Phase 7 — raw MP4/WebM upload, served as-is (no transcode,
    // no thumbnail). Nullable: most listings still won't have a video. See
    // BLOCKERS.md for why this is uploaded out-of-band via a dedicated route
    // handler rather than inline base64 like photoUrls.
    videoUrl: text('video_url'),
    contactPhone: varchar('contact_phone', { length: 30 }).notNull(),
    status: classifiedStatusEnum('status').notNull().default('active'),
    // Classifieds Phase 9.3 — task 4's visibility gate. Deliberately a
    // separate boolean from `status`, not a new enum value on it: this is
    // "hidden from search pending human review," an orthogonal concept to
    // active/expired/sold that every other status-based query already
    // branches on. Set true at creation time when a listing's total fraud
    // risk score exceeds 70 (src/lib/fraud-detection.ts); cleared by an
    // admin approving it. Direct-link access (`getById`) and the owner's
    // own views are unaffected — only list/search-type queries filter on
    // this, per task 4's own "hidden from public search" wording.
    needsReview: boolean('needs_review').notNull().default(false),
    // Incremented on every detail-page load (Classifieds Phase 2) — a raw
    // load counter, not a unique-visitor count; see BLOCKERS.md.
    viewCount: integer('view_count').notNull().default(0),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    // Optimization Phase 1 — task 3's own literal 5-column list, as 5
    // separate single-column indexes rather than one composite. `list`/
    // `adminList` filter on these dimensions independently (category
    // alone, area alone, a price range alone, or any combination) —
    // Postgres can combine separate single-column btree indexes via a
    // bitmap AND for whichever subset a given request actually filters
    // on, whereas one 5-column composite would only help queries
    // filtering a left-to-right prefix of that exact column order. See
    // BLOCKERS.md.
    index('classifieds_status_idx').on(table.status),
    index('classifieds_uae_area_idx').on(table.uaeArea),
    index('classifieds_price_idx').on(table.price),
    index('classifieds_condition_idx').on(table.condition),
    index('classifieds_category_idx').on(table.category),
    // Unbriefed but necessary: `posterId` is a foreign key with no
    // automatic index (Postgres never indexes the referencing side of a
    // FK for you, only the referenced side) and is filtered on directly
    // by `myListings`/`update`/`delete`/`markSold`/`getListingBuyers`/
    // `getSellerListings` — some of the most frequently hit queries in
    // this router. See BLOCKERS.md.
    index('classifieds_poster_id_idx').on(table.posterId),
  ]
);
