import { pgTable, uuid, varchar, text, timestamp, boolean } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { events } from './events';

export const galleryImages = pgTable('gallery_images', {
  id: uuid('id').primaryKey().defaultRandom(),
  eventId: uuid('event_id').references(() => events.id, { onDelete: 'set null' }),
  title: varchar('title', { length: 255 }).notNull(),
  caption: text('caption'),
  url: text('url').notNull(),
  uploadedBy: text('uploaded_by').references(() => user.id, { onDelete: 'set null' }),
  isPublished: boolean('is_published').notNull().default(false),
  tags: text('tags').array(),
  takenAt: timestamp('taken_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
