import { pgTable, uuid, text, varchar, jsonb, timestamp } from 'drizzle-orm/pg-core';
import { user } from './auth';

// `queryFilters` mirrors ClassifiedsBrowser's URL query params exactly
// (q/category/area/condition/priceMin/priceMax/rating/verified) — so
// saving a search is just "capture the current query string as JSON"
// and loading one is just "build /classifieds?<qs> from this JSON,
// navigate there." No separate filter-shape translation layer needed
// on either side. See BLOCKERS.md.
export const savedSearches = pgTable('saved_searches', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 200 }).notNull(),
  queryFilters: jsonb('query_filters').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});
