import { pgTable, uuid, text, integer, jsonb, timestamp, index } from 'drizzle-orm/pg-core';
import { user } from './auth';

// Advanced Business Directory Listing Page, deferred-items follow-up —
// "cross-device search history sync." Distinct from `saved_searches`
// (Classifieds Phase 8 / search.ts's own `saveSearch`) -- that's an
// explicit "keep this one" bookmark a visitor names themselves; this is
// an automatic log of every search a signed-in member runs, the same
// "recent searches" concept `getSearchHistory`'s own dropdown shows,
// just synced server-side instead of per-device localStorage so it
// follows the member across devices. `filters` mirrors
// `savedSearches.queryFilters` exactly -- same plain, uncast jsonb
// column (no `.$type<>()`), since that column's own comment already
// establishes this shape is a moving target across features and isn't
// worth a rigid TS type here either. Anonymous visitors get no history
// at all (nothing to key it to); the client's history UI is simply
// hidden when signed out.
export const searchHistory = pgTable(
  'search_history',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    searchQuery: text('search_query'),
    filters: jsonb('filters'),
    resultCount: integer('result_count'),
    searchedAt: timestamp('searched_at').notNull().defaultNow(),
  },
  (table) => [index('search_history_user_searched_idx').on(table.userId, table.searchedAt)]
);
