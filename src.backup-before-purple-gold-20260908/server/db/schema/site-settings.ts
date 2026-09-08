import { pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { settingCategoryEnum } from './enums';

// Admin Panel Upgrade — generic key/value settings store backing
// /admin/settings' four sections (site config, feature flags, rate
// limits, email templates). A row only exists once an admin overrides
// a value — every reader (src/lib/settings.ts) falls back to a
// hardcoded default when a key is absent, so this table starts empty
// and stays empty until an admin actually changes something (no seed
// migration, per this project's standing "no pnpm db:seed" rule).
// `value` is always a string; JSON-shaped settings (e.g. a rate limit's
// `{limit, windowSeconds}`) are stored JSON-encoded and parsed by their
// own reader, not by this table.
export const siteSettings = pgTable('site_settings', {
  key: text('key').primaryKey(),
  category: settingCategoryEnum('category').notNull(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  updatedByAdminId: text('updated_by_admin_id').references(() => user.id, { onDelete: 'set null' }),
});
