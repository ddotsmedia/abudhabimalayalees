import { pgTable, uuid, varchar, text, timestamp, boolean, integer } from 'drizzle-orm/pg-core';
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
  // Optimization Phase 2 — captured from sharp's own output metadata at
  // upload time (src/lib/image-processing.ts), not measured client-side.
  // The masonry layout on /gallery relies on each image's real aspect
  // ratio for its height; `next/image` needs an explicit width/height
  // (its `fill` mode needs a pre-sized parent instead, which a true
  // masonry grid doesn't have) to render without layout shift. Nullable:
  // every row uploaded before this phase, and any hotlinked/legacy-
  // migration URL this table also holds (see the router's own comment),
  // has neither — those keep rendering via a plain `<img>` fallback
  // rather than guessing dimensions.
  width: integer('width'),
  height: integer('height'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
