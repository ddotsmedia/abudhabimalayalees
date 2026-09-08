import { pgTable, uuid, integer, timestamp, index } from 'drizzle-orm/pg-core';
import { businesses } from './businesses';

// Advanced Business Directory Listing Page, deferred-items follow-up —
// `businesses.views` is a plain lifetime counter with no timestamp of
// when any given increment happened, so a real "views gained in the
// last 24h" trending score needs its own hourly snapshot of the counter
// to diff against, same "reconstruct a historical value from data that
// already exists" reasoning as review-badges.ts's own rising-star check,
// just backed by a real snapshot table here since (unlike that reviews
// table) `views` has no created-at trail of its own to replay.
// src/server/jobs/trending-score-worker.ts inserts one row per business
// every hour and prunes anything older than 48h — this table is a
// rolling window, not a permanent history.
export const businessViewSnapshots = pgTable(
  'business_view_snapshots',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    views: integer('views').notNull(),
    capturedAt: timestamp('captured_at').notNull().defaultNow(),
  },
  (table) => [index('business_view_snapshots_business_captured_idx').on(table.businessId, table.capturedAt)]
);
