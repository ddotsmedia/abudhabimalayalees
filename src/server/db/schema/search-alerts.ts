import { pgTable, uuid, text, timestamp, boolean, unique } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { savedSearches } from './saved-searches';
import { alertFrequencyEnum } from './enums';

// One alert config per saved search (unique on saved_search_id) — the
// brief's toggleAlert is a single per-saved-search bell, not a list of
// independent alert configs per search. `lastNotifiedAt` defaults to
// creation time, not null/epoch: a freshly-created alert should only
// ever surface listings posted after it existed, not flood the first
// check with the saved search's entire pre-existing backlog. No job
// exists yet to advance it after actually sending a notification (see
// BLOCKERS.md — task 4 explicitly deferred job execution); it stays at
// creation time until that's built.
export const searchAlerts = pgTable(
  'search_alerts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    savedSearchId: uuid('saved_search_id')
      .notNull()
      .references(() => savedSearches.id, { onDelete: 'cascade' }),
    alertFrequency: alertFrequencyEnum('alert_frequency').notNull().default('daily'),
    lastNotifiedAt: timestamp('last_notified_at').notNull().defaultNow(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [unique('search_alerts_saved_search_unique').on(table.savedSearchId)]
);
