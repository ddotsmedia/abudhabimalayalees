import { pgTable, uuid, varchar, text, integer, timestamp, index } from 'drizzle-orm/pg-core';
import { businesses } from './businesses';

// FEATURE: 360° Virtual Tours — scoped down from the literal brief,
// which (like the badges brief right before it) used integer ids
// referencing businesses.id via `integer(...).references(...)` while
// businesses.id is actually uuid, and split the AI-photo-to-360
// generation path (VirtualTourEasy) and Google Maps publishing into
// two features whose own pasted code was literal `// TODO` stubs that
// would return a fake success response — not built here, disclosed
// rather than faked (this app's own external-paid-service posture,
// same as Algolia/GMB/Google Places: build only what's genuinely real,
// gate the rest behind real credentials rather than fabricate a
// third-party API contract from an unverified product name). What's
// real and shipped: manual multi-photo panorama tours, viewed with a
// real panorama-rendering library (@photo-sphere-viewer/core), not the
// brief's `<iframe src={sceneUrl}>` (which only works if sceneUrl
// happens to already be a hosted CloudPano/Matterport embed URL — this
// app has no such account).
export const businessTourScenes = pgTable(
  'business_tour_scenes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    imageUrl: text('image_url').notNull(),
    title: varchar('title', { length: 255 }),
    description: text('description'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [index('business_tour_scenes_business_id_idx').on(table.businessId)]
);
