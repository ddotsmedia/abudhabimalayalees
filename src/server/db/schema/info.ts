import { pgTable, pgEnum, uuid, varchar, text, timestamp, integer, index } from 'drizzle-orm/pg-core';
import { user } from './auth';

// Info Hub — practical guides for newcomers. Only admin-written `verified`
// articles can be published in PR 1; `community_tip` is used by member
// submissions in PR 2 and is never published without admin review.
export const infoKindEnum = pgEnum('info_kind', ['verified', 'community_tip']);
export const infoStatusEnum = pgEnum('info_status', ['draft', 'pending_review', 'published', 'rejected', 'archived']);

export const infoArticles = pgTable(
  'info_articles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    authorId: text('author_id').references(() => user.id, { onDelete: 'set null' }),
    kind: infoKindEnum('kind').notNull().default('verified'),
    category: varchar('category', { length: 40 }).notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    slug: varchar('slug', { length: 255 }).notNull().unique(),
    summary: varchar('summary', { length: 320 }),
    content: text('content').notNull(),
    sourceName: varchar('source_name', { length: 160 }),
    sourceUrl: text('source_url'),
    lastVerifiedAt: timestamp('last_verified_at'),
    language: varchar('language', { length: 2 }).notNull().default('en'),
    status: infoStatusEnum('status').notNull().default('draft'),
    reviewNote: text('review_note'),
    reviewedBy: text('reviewed_by').references(() => user.id, { onDelete: 'set null' }),
    reviewedAt: timestamp('reviewed_at'),
    publishedAt: timestamp('published_at'),
    views: integer('views').notNull().default(0),
    metaTitle: varchar('meta_title', { length: 255 }),
    metaDescription: varchar('meta_description', { length: 320 }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    index('info_articles_status_category_published_idx').on(table.status, table.category, table.publishedAt),
    index('info_articles_status_kind_idx').on(table.status, table.kind),
  ]
);

export const infoFeedback = pgTable(
  'info_feedback',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    articleId: uuid('article_id')
      .notNull()
      .references(() => infoArticles.id, { onDelete: 'cascade' }),
    userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
    reason: varchar('reason', { length: 20 }).notNull(),
    note: varchar('note', { length: 500 }),
    status: varchar('status', { length: 20 }).notNull().default('open'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [index('info_feedback_article_idx').on(table.articleId)]
);
