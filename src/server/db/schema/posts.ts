import { pgTable, uuid, varchar, text, timestamp, integer } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { postCategoryEnum, postStatusEnum } from './enums';

export const posts = pgTable('posts', {
  id: uuid('id').primaryKey().defaultRandom(),
  authorId: text('author_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  content: text('content').notNull(),
  excerpt: varchar('excerpt', { length: 320 }),
  category: postCategoryEnum('category').notNull().default('general'),
  tags: text('tags').array(),
  featuredImage: text('featured_image'),
  images: text('images').array(),
  status: postStatusEnum('status').notNull().default('draft'),
  publishedAt: timestamp('published_at'),
  views: integer('views').notNull().default(0),
  metaTitle: text('meta_title'),
  metaDescription: text('meta_description'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
