import { pgTable, uuid, integer, timestamp } from 'drizzle-orm/pg-core';
import { classifieds } from './classifieds';

// Classifieds Phase 8.3 — one row per price snapshot, captured on listing
// creation and again whenever an update explicitly touches `price` (see
// classifieds.create/update). `priceSnapshot` is nullable, matching
// classifieds.price itself — a "contact for price" listing snapshotting
// null is still meaningful history, not an error. Feeds the optional
// price-trend line (task 4) once 30+ days of real history exists; the
// core price-heatmap (task 2) reads live classifieds.price instead, since
// it's a distribution of *current* prices, not a history.
export const priceHistory = pgTable('price_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  classifiedId: uuid('classified_id')
    .notNull()
    .references(() => classifieds.id, { onDelete: 'cascade' }),
  priceSnapshot: integer('price_snapshot'),
  recordedAt: timestamp('recorded_at').notNull().defaultNow(),
});
