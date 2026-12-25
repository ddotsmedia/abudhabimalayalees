import { boolean, index, jsonb, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { user } from './auth';

/** What the owner writes, and what an admin checks before it is public. */
export type OrganisationDetails = {
  name: string;
  kind: string;
  area: string;
  about: string;
  contactPerson: string;
  /** +9715xxxxxxxx */
  phone: string;
  email: string | null;
  website: string | null;
  showContact: boolean;
};

// A community organisation that a member registered. One for each website account.
// contactPerson is for admins only; phone and email are public only with showContact.
export const organisations = pgTable(
  'organisations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerId: text('owner_id').notNull().unique().references(() => user.id, { onDelete: 'cascade' }),
    slug: varchar('slug', { length: 200 }).notNull().unique(),
    name: varchar('name', { length: 160 }).notNull(),
    kind: varchar('kind', { length: 40 }).notNull(),
    area: varchar('area', { length: 120 }).notNull(),
    about: varchar('about', { length: 1500 }).notNull(),
    contactPerson: varchar('contact_person', { length: 160 }).notNull(),
    phone: varchar('phone', { length: 30 }).notNull(),
    email: varchar('email', { length: 200 }),
    website: varchar('website', { length: 500 }),
    showContact: boolean('show_contact').notNull().default(false),
    /** 'pending' | 'approved' | 'rejected' */
    status: varchar('status', { length: 10 }).notNull().default('pending'),
    /** New details for an approved organisation. The page shows the old ones until an admin approves these. */
    changes: jsonb('changes').$type<OrganisationDetails>(),
    /** Why an admin said no. The owner reads it. */
    note: varchar('note', { length: 400 }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [index('organisations_status_idx').on(t.status, t.updatedAt)]
);
