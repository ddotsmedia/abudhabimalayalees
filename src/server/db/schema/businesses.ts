import { pgTable, uuid, varchar, text, timestamp, integer, boolean } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { businessCategoryEnum, businessStatusEnum } from './enums';

// Community business directory — distinct from `ads` (paid banner/campaign
// listings for the /advertise page). Genuinely new domain, not a reuse of
// an existing table — see BLOCKERS.md Phase 4 task 1 for the analysis.
//
// `area` is free text, not the Phase 3 `uaeAreaEnum` — the legacy
// Business.js model stores it as free text ("e.g. Mussafah, Khalifa City")
// and real legacy data doesn't consistently match the members enum's
// spelling (e.g. "Mussafah" vs the member enum's "Musaffah"). Forcing it
// into a closed enum here would lose fidelity to the source data.
export const businesses = pgTable('businesses', {
  id: uuid('id').primaryKey().defaultRandom(),
  ownerId: text('owner_id').references(() => user.id, { onDelete: 'set null' }),
  name: varchar('name', { length: 200 }).notNull(),
  category: businessCategoryEnum('category').notNull().default('other'),
  description: text('description'),
  logoUrl: text('logo_url'),
  phone: varchar('phone', { length: 40 }),
  whatsapp: varchar('whatsapp', { length: 40 }),
  email: varchar('email', { length: 120 }),
  website: varchar('website', { length: 200 }),
  area: varchar('area', { length: 120 }),
  address: text('address'),
  emirate: varchar('emirate', { length: 60 }).notNull().default('Abu Dhabi'),
  isFeatured: boolean('is_featured').notNull().default(false),
  status: businessStatusEnum('status').notNull().default('published'),
  views: integer('views').notNull().default(0),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
