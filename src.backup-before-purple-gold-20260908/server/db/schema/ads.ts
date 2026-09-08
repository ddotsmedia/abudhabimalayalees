import { pgTable, uuid, varchar, text, timestamp, integer, boolean, numeric, jsonb } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { adTypeEnum, adPlacementEnum, adPackageEnum, adStatusEnum } from './enums';

export const ads = pgTable('ads', {
  id: uuid('id').primaryKey().defaultRandom(),
  companyName: varchar('company_name', { length: 255 }).notNull(),
  campaignTitle: varchar('campaign_title', { length: 255 }),
  tagline: text('tagline'),
  websiteUrl: text('website_url'),
  logoUrl: text('logo_url'),
  bannerImageUrl: text('banner_image_url'),
  adType: adTypeEnum('ad_type').notNull().default('banner_top'),
  placement: adPlacementEnum('placement').notNull().default('homepage'),
  adPackage: adPackageEnum('ad_package').notNull().default('bronze'),
  startDate: timestamp('start_date'),
  endDate: timestamp('end_date'),
  priceAed: numeric('price_aed', { precision: 10, scale: 2 }),
  isPaid: boolean('is_paid').notNull().default(false),
  status: adStatusEnum('status').notNull().default('pending'),
  impressions: integer('impressions').notNull().default(0),
  clicks: integer('clicks').notNull().default(0),
  contactName: text('contact_name'),
  contactEmail: text('contact_email'),
  contactPhone: text('contact_phone'),
  notes: text('notes'),
  handledBy: text('handled_by').references(() => user.id, { onDelete: 'set null' }),
  ownerId: text('owner_id').references(() => user.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// Singleton row (id fixed to 'main') driving the public /advertise page.
// Nested sections (hero stats, benefits, packages, faqs, testimonials, ...)
// are stored as JSONB rather than normalized — Phase 0 is scaffolding only,
// no page design yet, and the shape mirrors the legacy Mongo document
// closely enough to make a later data migration straightforward.
export const adsPageContent = pgTable('ads_page_content', {
  id: text('id').primaryKey().default('main'),
  content: jsonb('content').notNull().default({}),
  lastModifiedBy: text('last_modified_by').references(() => user.id, { onDelete: 'set null' }),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
