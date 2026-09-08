import { pgTable, uuid, text, varchar, jsonb, timestamp } from 'drizzle-orm/pg-core';
import { user } from './auth';

// `queryFilters` mirrors ClassifiedsBrowser's URL query params exactly
// (q/category/area/condition/priceMin/priceMax/rating/verified) — so
// saving a search is just "capture the current query string as JSON"
// and loading one is just "build /classifieds?<qs> from this JSON,
// navigate there." No separate filter-shape translation layer needed
// on either side. See BLOCKERS.md.
//
// Business Directory Phase 10.3 -- `scope` distinguishes which
// feature's own filter-shape `queryFilters` was captured from
// (Classifieds Phase 8's original `q/category/area/...` shape vs. this
// phase's own `search.advancedSearch` shape) now that a second, wholly
// different feature reuses this same generic table rather than
// inventing a parallel one. Defaults to 'classifieds' so every
// pre-existing row (all of them, from before this phase) keeps
// meaning exactly what it always did with zero backfill needed; new
// rows always set it explicitly. Every read site must filter on this
// column now -- an unscoped `getSavedSearches` would otherwise mix
// business-directory searches into a classifieds user's own list (and
// vice versa). See BLOCKERS.md.
export const savedSearches = pgTable('saved_searches', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 200 }).notNull(),
  queryFilters: jsonb('query_filters').notNull(),
  scope: varchar('scope', { length: 30 }).notNull().default('classifieds'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});
