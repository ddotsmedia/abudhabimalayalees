import { index, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { user } from './auth';

// Members' suggestions and feedback. Only admins ever read these; never show them on a public page.
export const suggestions = pgTable(
  'suggestions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    about: varchar('about', { length: 10 }).notNull(),
    kind: varchar('kind', { length: 12 }).notNull(),
    message: varchar('message', { length: 2000 }).notNull(),
    ownerId: text('owner_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    /** 'new' | 'done' */
    status: varchar('status', { length: 8 }).notNull().default('new'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('suggestions_status_idx').on(t.status, t.createdAt)]
);
