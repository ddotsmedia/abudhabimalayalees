import { pgTable, uuid, varchar, doublePrecision, text, timestamp, index } from 'drizzle-orm/pg-core';

// SEO Phase 6.1 task 1 — "measure... send metrics to analytics." Before
// this phase, `WebVitalsReporter`/`POST /api/web-vitals` (Optimization
// Phase 5) only `console.log`'d each metric — real for a developer
// tailing `pm2 logs`, but nothing an admin page (task 5) could query
// historically or aggregate. This is that missing persistence, same
// "small, purpose-built, anonymous, unpruned log table" precedent as
// `search_query_log` (Business Directory Phase 10.3) — no `userId`
// (this is aggregate page-performance data, not a per-user record), no
// pruning job (same posture as every other unpruned activity table in
// this schema, acceptable at this app's real traffic scale).
//
// `name` is deliberately a free `varchar`, not a pgEnum — Next's own
// `useReportWebVitals` reports whatever metric names the underlying
// `web-vitals` library currently defines (confirmed both `onFID` and
// `onINP` exist in the installed Next 16 build; Google's own Core Web
// Vitals set replaced FID with INP as of March 2024, though FID may
// still arrive from older cached clients/instrumentation), and a closed
// enum would need a migration every time that upstream set changes.
// `rating` mirrors the metric's own client-computed 'good'/
// 'needs-improvement'/'poor' bucket rather than being recomputed
// server-side, since the real threshold table lives in the `web-vitals`
// library itself, not duplicated here.
export const webVitalsLog = pgTable(
  'web_vitals_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 20 }).notNull(),
    value: doublePrecision('value').notNull(),
    rating: varchar('rating', { length: 20 }),
    path: text('path'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    // Backs the admin summary's own GROUP BY (name), and a time-bounded
    // "last 7 days" scan — the only two query shapes this table serves.
    index('web_vitals_log_name_created_at_idx').on(table.name, table.createdAt),
  ]
);
