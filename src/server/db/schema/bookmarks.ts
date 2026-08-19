import { pgTable, uuid, text, timestamp, uniqueIndex, check, index } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { user } from './auth';
import { jobs } from './jobs';
import { events } from './events';
import { posts } from './posts';

// Phase 1 Bookmarks — a generalized sibling to `business_favorites`
// (Advanced Business Directory Listing Page) and `favorites`
// (Classifieds Phase 2, classifieds-only), both left untouched — this
// covers the 3 content types that had no save/bookmark concept at all
// (jobs, events, news). Same "exactly one target" CHECK + partial
// unique index shape as verification_badges/compliance_audits/
// document_vault/social_links elsewhere in this schema, rather than a
// generic contentType+contentId pair — keeps real per-type FK
// integrity (correct cascading delete per type) instead of a
// polymorphic column with no FK at all.
export const bookmarks = pgTable(
  'bookmarks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    jobId: uuid('job_id').references(() => jobs.id, { onDelete: 'cascade' }),
    eventId: uuid('event_id').references(() => events.id, { onDelete: 'cascade' }),
    newsId: uuid('news_id').references(() => posts.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    check(
      'bookmarks_exactly_one_target',
      sql`((${table.jobId} IS NOT NULL)::int + (${table.eventId} IS NOT NULL)::int + (${table.newsId} IS NOT NULL)::int) = 1`
    ),
    uniqueIndex('bookmarks_user_job_unique').on(table.userId, table.jobId).where(sql`${table.jobId} IS NOT NULL`),
    uniqueIndex('bookmarks_user_event_unique').on(table.userId, table.eventId).where(sql`${table.eventId} IS NOT NULL`),
    uniqueIndex('bookmarks_user_news_unique').on(table.userId, table.newsId).where(sql`${table.newsId} IS NOT NULL`),
    index('bookmarks_user_id_idx').on(table.userId),
  ]
);
