import { pgTable, uuid, varchar, text, integer, timestamp, index } from 'drizzle-orm/pg-core';
import { productCategories } from './product-categories';

// Business Directory Phase 10.3 -- task 3's "smart suggestions ...
// based on popular searches" needs a real signal to be popular *from*.
// Nothing in this schema tracks search activity anywhere (only page
// views, on `businesses.views`/`members.views`) -- this is a genuinely
// new, minimal, purpose-built log table, same "small new table for a
// signal nothing else provides" precedent as `business_reviews`'s own
// spam-detection columns. Anonymous (no `userId`) -- this is aggregate
// popularity data for suggestion ranking, not a per-user history
// feature, so there's no reason to tie it to an account. Only written
// when a search actually returns at least one result (`getSuggestions`
// below), so a typo'd or over-narrow search doesn't pollute what counts
// as "popular." No pruning job exists -- same posture as every other
// unpruned reference/activity table in this schema (e.g.
// `business_reviews` itself is never pruned either) -- acceptable at
// this app's real traffic scale.
export const searchQueryLog = pgTable(
  'search_query_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    categoryId: uuid('category_id').references(() => productCategories.id, { onDelete: 'set null' }),
    emirate: varchar('emirate', { length: 60 }),
    searchQuery: text('search_query'),
    resultCount: integer('result_count').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    // Backs `getSuggestions`'s own GROUP BY (categoryId, emirate) —
    // the only aggregation this table exists to serve.
    index('search_query_log_category_emirate_idx').on(table.categoryId, table.emirate),
  ]
);
