import { pgTable, uuid, varchar, text, timestamp, doublePrecision, index } from 'drizzle-orm/pg-core';
import { businesses } from './businesses';

// Business Registration Steps 3-4 — "Add another location" (branches/
// offices). Deliberately NOT a replacement for `businesses.area`/
// `address`/`emirate`/`latitude`/`longitude`/`phone`/`whatsapp` — this
// schema has always modeled "one businesses row is one (headquarters)
// location" (see businesses.ts's own `businessHours` comment), and
// changing that would ripple into every existing reader of those
// columns (search, map, directory cards, NAP/SEO schema.org output,
// etc.) for a task whose own brief only asks for *additional* branch
// locations. So the owner's existing registration fields stay the
// headquarters; rows here are purely the extra ones, rendered alongside
// a synthetic "★ Headquarters" entry sourced from the `businesses` row
// itself (see `businesses.getLocations`).
export const businessLocations = pgTable(
  'business_locations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    label: varchar('label', { length: 120 }).notNull(),
    emirate: varchar('emirate', { length: 60 }).notNull(),
    area: varchar('area', { length: 120 }),
    address: text('address').notNull(),
    phone: varchar('phone', { length: 40 }),
    whatsapp: varchar('whatsapp', { length: 40 }),
    latitude: doublePrecision('latitude'),
    longitude: doublePrecision('longitude'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [index('business_locations_business_id_idx').on(table.businessId)]
);
