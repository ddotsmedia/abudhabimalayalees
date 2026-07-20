import { pgTable, uuid, varchar, text, numeric, integer, boolean, timestamp, index } from 'drizzle-orm/pg-core';
import { businesses } from './businesses';

// Business Directory Phase 2.1 — a business's own service/product
// catalog. `price` is a real `numeric` (not `integer` like `classifieds.
// price`) since task 1 explicitly asked for "decimal" — services/
// products realistically price at fractions of a currency unit
// (AED 99.50 for a haircut) unlike classifieds' whole-AED convention.
// `category` is free text, not a new enum — no service/product category
// taxonomy exists anywhere in this schema, and forcing one now would be
// a bigger, unbriefed scope increase than this task asks for (same
// "real-world variety over a closed enum" choice as `businesses.area`).
// `inquiryCount` is unbriefed but necessary: task 2's "sortable by...
// popularity" needs a real signal, and services have no detail page of
// their own to attach a page-view counter to (unlike `businesses.views`/
// `classifieds.views`) — a real interest signal instead, incremented by
// `business.inquireService`.
export const services = pgTable(
  'services',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 200 }).notNull(),
    description: text('description'),
    price: numeric('price', { precision: 10, scale: 2 }),
    currency: varchar('currency', { length: 10 }).notNull().default('AED'),
    durationMinutes: integer('duration_minutes'),
    category: varchar('category', { length: 120 }),
    isActive: boolean('is_active').notNull().default(true),
    inquiryCount: integer('inquiry_count').notNull().default(0),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    // `business.getServices`' own "list this business's active
    // services" query filters both together.
    index('services_business_id_is_active_idx').on(table.businessId, table.isActive),
  ]
);

// Task 1's own literal separate table (not a jsonb array like Business
// Directory Phase 1.4's `case_studies.gallery_photos`) — one row per
// photo, task's own explicit schema.
export const servicePhotos = pgTable(
  'service_photos',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    serviceId: uuid('service_id')
      .notNull()
      .references(() => services.id, { onDelete: 'cascade' }),
    photoUrl: text('photo_url').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [index('service_photos_service_id_idx').on(table.serviceId)]
);
