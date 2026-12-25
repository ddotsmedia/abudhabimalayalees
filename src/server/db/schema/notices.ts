import { index, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { user } from './auth';

// Community notices. Public only with status 'approved', and never with the sender's name.
export const communityNotices = pgTable(
  'community_notices',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** 'announcement' | 'condolence' | 'lost' | 'found' */
    kind: varchar('kind', { length: 20 }).notNull(),
    title: varchar('title', { length: 160 }).notNull(),
    details: varchar('details', { length: 1500 }).notNull(),
    ownerId: text('owner_id').references(() => user.id, { onDelete: 'set null' }),
    /** 'pending' | 'approved' | 'rejected' */
    status: varchar('status', { length: 10 }).notNull().default('pending'),
    note: varchar('note', { length: 400 }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('community_notices_status_idx').on(t.status, t.createdAt), index('community_notices_owner_idx').on(t.ownerId)]
);
