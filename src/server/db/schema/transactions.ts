import { pgTable, uuid, text, timestamp } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { classifieds } from './classifieds';
import { transactionStatusEnum } from './enums';

// Classifieds Phase 9.2 — one transaction per listing (no re-sell/
// re-list feature exists anywhere in this app for a listing to ever
// need a second one), hence the UNIQUE on `listingId` rather than a
// surrogate history of attempts. `buyerId` is resolved from Phase 9.1's
// `conversations` table at `markSold` time (this app has no checkout/
// payment flow to source a buyer from otherwise) — see
// classifieds.markSold and BLOCKERS.md for what happens when that
// signal is ambiguous or absent.
export const transactions = pgTable('transactions', {
  id: uuid('id').primaryKey().defaultRandom(),
  listingId: uuid('listing_id')
    .notNull()
    .unique()
    .references(() => classifieds.id, { onDelete: 'cascade' }),
  buyerId: text('buyer_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  sellerId: text('seller_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  status: transactionStatusEnum('status').notNull().default('completed'),
  completedAt: timestamp('completed_at').notNull().defaultNow(),
  transactionNotes: text('transaction_notes'),
});
