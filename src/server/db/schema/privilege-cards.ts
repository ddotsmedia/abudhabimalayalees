import { boolean, date, index, pgTable, timestamp, unique, uuid, varchar } from 'drizzle-orm/pg-core';
import { admGroupRegistrations } from './adm-group-registrations';

// Privilege cards from partner companies. Added and published by an admin. Free for members.
export const privilegeCards = pgTable('privilege_cards', {
  id: uuid('id').primaryKey().defaultRandom(),
  company: varchar('company', { length: 160 }).notNull(),
  benefit: varchar('benefit', { length: 200 }).notNull(),
  details: varchar('details', { length: 1000 }),
  /** One extra thing the company needs to know. Empty = nothing else is asked. */
  question: varchar('question', { length: 200 }),
  /** Last day to apply, in Abu Dhabi. Empty = no end date. */
  lastDate: date('last_date', { mode: 'string' }),
  isPublished: boolean('is_published').notNull().default(false),
  /** First time it was published: members are told about new ones. */
  openedAt: timestamp('opened_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const cardApplications = pgTable(
  'card_applications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cardId: uuid('card_id').notNull().references(() => privilegeCards.id, { onDelete: 'cascade' }),
    memberId: uuid('member_id').notNull().references(() => admGroupRegistrations.id, { onDelete: 'cascade' }),
    answer: varchar('answer', { length: 300 }),
    /** When the member agreed to share their details with this company. */
    consentAt: timestamp('consent_at').notNull().defaultNow(),
    /** 'pending' | 'approved' | 'rejected' */
    status: varchar('status', { length: 10 }).notNull().default('pending'),
    /** Told to the member when not approved. */
    note: varchar('note', { length: 300 }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [unique('card_applications_once').on(t.cardId, t.memberId), index('card_applications_member_idx').on(t.memberId)]
);
