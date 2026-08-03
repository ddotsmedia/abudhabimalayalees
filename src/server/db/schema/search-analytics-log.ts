import { pgTable, uuid, varchar, text, integer, timestamp, index } from 'drizzle-orm/pg-core';

// Algolia Search Engine (BLOCKERS.md #248) — a genuinely new, separate
// table from the pre-existing `search_query_log`
// (src/server/db/schema/search-query-log.ts, Business Directory Phase
// 10.3). That table is deliberately narrow on purpose: business-search
// only, categoryId/emirate dimensions only, and — critically — it only
// writes a row when a search actually returns at least one result,
// specifically so a typo'd or over-narrow search doesn't pollute what
// counts as "popular" for its one real consumer (`getSuggestions`'s
// suggestion ranking). Repurposing or widening that table's behavior
// to also log zero-result searches would degrade that existing,
// working suggestion-ranking precision — not an acceptable trade.
//
// This table exists for a different, genuinely new purpose: real
// search-analytics reporting (popular searches, no-results searches as
// an actionable content/inventory gap signal, and a volume trend) across
// ALL THREE searchable entity types this app has (business/job/member),
// not just businesses — and it logs every real search, including
// zero-result ones, since a no-results search is exactly the signal
// this table exists to surface. Anonymous (no userId), same "aggregate
// signal, not a per-user history feature" reasoning as
// `search_query_log` itself. No pruning job — same posture as every
// other unpruned activity/log table in this schema
// (`search_query_log`, `business_view_snapshots`, `web_vitals_log`),
// acceptable at this app's real traffic scale.
export const SEARCH_ANALYTICS_ENTITY_VALUES = ['business', 'job', 'member'] as const;
export type SearchAnalyticsEntity = (typeof SEARCH_ANALYTICS_ENTITY_VALUES)[number];

export const searchAnalyticsLog = pgTable(
  'search_analytics_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    entityType: varchar('entity_type', { length: 20 }).notNull().$type<SearchAnalyticsEntity>(),
    searchQuery: text('search_query'),
    resultCount: integer('result_count').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    // Backs the admin "popular searches" / "no-results searches"
    // aggregations (GROUP BY entityType, searchQuery over a recent
    // window) and the volume-trend query (GROUP BY day).
    index('search_analytics_log_entity_created_idx').on(table.entityType, table.createdAt),
    index('search_analytics_log_result_count_idx').on(table.resultCount),
  ]
);
