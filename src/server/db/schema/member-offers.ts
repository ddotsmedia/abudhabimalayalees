import { pgTable, uuid, varchar, text, timestamp, date, boolean, index } from 'drizzle-orm/pg-core';

// Discounts a local business gives to Abudhabi Malayalees members. Added by an admin only, free for the business.
export const memberOffers = pgTable(
  'member_offers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessName: varchar('business_name', { length: 160 }).notNull(),
    offer: varchar('offer', { length: 200 }).notNull(),
    details: varchar('details', { length: 1000 }),
    area: varchar('area', { length: 120 }).notNull(),
    phone: varchar('phone', { length: 30 }),
    website: text('website'),
    /** Last day it can be used, in Abu Dhabi. Empty = no end date given. */
    validUntil: date('valid_until', { mode: 'string' }),
    isPublished: boolean('is_published').notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [index('member_offers_published_idx').on(t.isPublished, t.createdAt)]
);
