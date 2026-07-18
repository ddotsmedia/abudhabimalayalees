import { pgTable, uuid, text, timestamp } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { localeEnum } from './enums';

// Registration Phase 8.1 — one row per user, upserted by
// `profile.updateLocalePreference`. Signed-out visitors never get a row
// here; their locale choice lives in a cookie/localStorage only (see
// BLOCKERS.md).
export const userPreferences = pgTable('user_preferences', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull().unique().references(() => user.id, { onDelete: 'cascade' }),
  locale: localeEnum('locale').notNull().default('en'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
