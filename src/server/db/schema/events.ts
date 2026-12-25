import { pgTable, uuid, varchar, text, timestamp, integer, boolean, numeric } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { organisations } from './organisations';
import { eventCategoryEnum, eventTypeEnum, eventStatusEnum } from './enums';

export const events = pgTable('events', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizerId: text('organizer_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  /** Set when an approved organisation posted it. */
  organisationId: uuid('organisation_id').references(() => organisations.id, { onDelete: 'set null' }),
  title: varchar('title', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  description: text('description').notNull(),
  shortDescription: varchar('short_description', { length: 200 }),
  category: eventCategoryEnum('category').notNull().default('other'),
  eventType: eventTypeEnum('event_type').notNull().default('offline'),
  startDate: timestamp('start_date').notNull(),
  endDate: timestamp('end_date').notNull(),
  venue: text('venue'),
  address: text('address'),
  city: text('city'),
  country: text('country'),
  virtualLink: text('virtual_link'),
  capacity: integer('capacity'),
  featuredImage: text('featured_image'),
  images: text('images').array(),
  status: eventStatusEnum('status').notNull().default('draft'),
  isFree: boolean('is_free').notNull().default(true),
  priceAmount: numeric('price_amount', { precision: 10, scale: 2 }),
  priceCurrency: varchar('price_currency', { length: 10 }).default('AED'),
  tags: text('tags').array(),
  requirements: text('requirements'),
  contactEmail: text('contact_email'),
  contactPhone: text('contact_phone'),
  metaTitle: text('meta_title'),
  metaDescription: text('meta_description'),
  views: integer('views').notNull().default(0),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
