import { index, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { memberOffers } from './member-offers';

// A company asking to give a discount to members or privilege card holders. Seen by admins only.
export const partnerRequests = pgTable(
  'partner_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyName: varchar('company_name', { length: 160 }).notNull(),
    businessType: varchar('business_type', { length: 120 }).notNull(),
    area: varchar('area', { length: 120 }).notNull(),
    contactPerson: varchar('contact_person', { length: 160 }).notNull(),
    /** +9715xxxxxxxx */
    phone: varchar('phone', { length: 30 }).notNull(),
    email: varchar('email', { length: 200 }),
    website: text('website'),
    /** 'members' | 'card' | 'both' */
    program: varchar('program', { length: 10 }).notNull(),
    offer: varchar('offer', { length: 200 }).notNull(),
    details: varchar('details', { length: 900 }),
    /** 'pending' | 'contacted' | 'approved' | 'rejected' */
    status: varchar('status', { length: 10 }).notNull().default('pending'),
    /** The offer made from this request. */
    offerId: uuid('offer_id').references(() => memberOffers.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [index('partner_requests_status_idx').on(t.status, t.createdAt)]
);
