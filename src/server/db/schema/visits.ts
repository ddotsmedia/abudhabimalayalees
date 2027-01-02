import { date, integer, pgTable, primaryKey, varchar } from 'drizzle-orm/pg-core';

// Our own visitor counts, without cookies. Totals only: no IP address, account or browser details are stored.
export const pageViews = pgTable(
  'page_views',
  {
    day: date('day').notNull(),
    path: varchar('path', { length: 80 }).notNull(),
    source: varchar('source', { length: 12 }).notNull(),
    views: integer('views').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.day, t.path, t.source] })]
);

/** One row per visitor per day: a one-way code that changes every day, deleted after 90 days. */
export const visitorDays = pgTable(
  'visitor_days',
  { day: date('day').notNull(), code: varchar('code', { length: 32 }).notNull() },
  (t) => [primaryKey({ columns: [t.day, t.code] })]
);
