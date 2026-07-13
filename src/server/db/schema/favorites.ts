import { pgTable, uuid, text, timestamp, unique } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { classifieds } from './classifieds';

// A user can favorite a given listing at most once — enforced at the DB
// level (unique constraint), same "backstop, don't just pre-check"
// pattern as classified_ratings' one-per-reviewer constraint. Cascades
// on either side being deleted (account removed, or the listing itself
// removed) — an orphaned favorite pointing at nothing is meaningless.
export const favorites = pgTable(
  'favorites',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    classifiedId: uuid('classified_id')
      .notNull()
      .references(() => classifieds.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [unique('favorites_user_classified_unique').on(table.userId, table.classifiedId)]
);
