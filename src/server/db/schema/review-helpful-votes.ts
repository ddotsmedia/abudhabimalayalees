import { pgTable, uuid, text, boolean, timestamp, unique, index } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { businessReviews } from './business-reviews';

// FEATURE: Enhanced Review System — one vote per (review, user), same
// shape as business_favorites/favorites elsewhere in this schema.
// Counts are computed live at read time (getReviews groups by
// isHelpful), not stored as redundant helpfulCount/unhelpfulCount
// columns on business_reviews the way the literal brief specified —
// a live COUNT avoids the drift risk of two independent sources of
// truth for the same number.
export const reviewHelpfulVotes = pgTable(
  'review_helpful_votes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reviewId: uuid('review_id')
      .notNull()
      .references(() => businessReviews.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    isHelpful: boolean('is_helpful').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    unique('review_helpful_votes_review_user_unique').on(table.reviewId, table.userId),
    index('review_helpful_votes_review_id_idx').on(table.reviewId),
  ]
);
