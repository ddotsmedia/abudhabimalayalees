import { pgTable, text, real, integer, boolean, timestamp } from 'drizzle-orm/pg-core';
import { user } from './auth';

// Classifieds Phase 8.2 — one row per seller (classifieds.posterId),
// recomputed eagerly whenever a signal that feeds it changes (a rating
// is added, or a listing is marked sold — see src/lib/seller-performance.ts)
// rather than on a nightly cron, since this app has no cron/repeatable-job
// infrastructure at all and adding one for a single feature would be a
// disproportionate lift. `sellerId` is the primary key (not a separate
// uuid id) — there is exactly one performance row per seller, never a
// history of them, so a natural key is simpler than a surrogate one.
//
// `responseTimeHours` is schema'd per the brief's own literal column
// list but is never populated — this app has no messaging/conversation
// system anywhere (confirmed via grep; classifieds contact is a plain
// phone number, not in-app messages), so there's no real signal to
// compute a response time from. Left nullable, always null, excluded
// from the score formula — see BLOCKERS.md for why the true max
// achievable score is 90, not 100, until a messaging feature exists
// (same disclosed-gap shape as Registration Phase 2.1's completeness
// score before Phase 2.2 closed it).
export const sellerPerformance = pgTable('seller_performance', {
  sellerId: text('seller_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  avgRating: real('avg_rating').notNull().default(0),
  totalRatings: integer('total_ratings').notNull().default(0),
  completionRate: real('completion_rate').notNull().default(0),
  totalSales: integer('total_sales').notNull().default(0),
  repeatBuyerCount: integer('repeat_buyer_count').notNull().default(0),
  responseTimeHours: real('response_time_hours'),
  score: real('score').notNull().default(0),
  isTrusted: boolean('is_trusted').notNull().default(false),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
