import { pgTable, uuid, integer, text, timestamp, unique, check } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { user } from './auth';
import { classifieds } from './classifieds';

// One rating per (listing, reviewer) — enforced at the DB level (unique
// constraint), not just app-side, same "backstop a race, don't just
// pre-check" pattern as llh_registrations' Emirates ID constraint. The
// 1-5 range gets the same double coverage: Zod validates it at the
// tRPC boundary, and a CHECK constraint backstops it in case any other
// write path is ever added. Cascades on both the listing and the
// reviewer's user row being deleted — a rating orphaned from either
// side is meaningless. See BLOCKERS.md.
export const classifiedRatings = pgTable(
  'classified_ratings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    listingId: uuid('listing_id')
      .notNull()
      .references(() => classifieds.id, { onDelete: 'cascade' }),
    reviewerId: text('reviewer_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(),
    reviewText: text('review_text'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    unique('classified_ratings_listing_reviewer_unique').on(table.listingId, table.reviewerId),
    check('classified_ratings_rating_range', sql`${table.rating} >= 1 AND ${table.rating} <= 5`),
  ]
);
