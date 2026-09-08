import { pgTable, uuid, text, timestamp, unique, index } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { businesses } from './businesses';

// Advanced Business Directory Listing Page — task's own heart/save
// icon. The existing `favorites` table (Classifieds Phase 2's own
// "save a listing" feature) is classifieds-only — `classifiedId` NOT
// NULL, no business column at all, so this is a genuinely new sibling
// table rather than widening that one's unique constraint. Same shape
// (userId, target id, createdAt, one row per pair) as that table,
// scoped to businesses instead.
export const businessFavorites = pgTable(
  'business_favorites',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    unique('business_favorites_user_business_unique').on(table.userId, table.businessId),
    index('business_favorites_user_id_idx').on(table.userId),
    index('business_favorites_business_id_idx').on(table.businessId),
  ]
);
