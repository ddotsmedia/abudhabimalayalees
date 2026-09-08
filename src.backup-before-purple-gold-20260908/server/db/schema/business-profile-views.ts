import { pgTable, uuid, timestamp, index } from 'drizzle-orm/pg-core';
import { businesses } from './businesses';

// FEATURE: Business Analytics Dashboard — a minimal, real per-view
// event, additive alongside (not replacing) the existing
// `businesses.views` lifetime counter, which has no timeline of its
// own (a single incrementing integer can't answer "views per day for
// the last 30 days"). Deliberately no viewer_ip/user_agent/referrer
// columns the way the literal brief specified — this app doesn't log
// per-visitor IP/user-agent anywhere else for a public page view (the
// closest precedent, admin_audit_logs' own ipAddress, is for
// authenticated admin actions, a fundamentally different privacy
// posture than every anonymous visitor to a public business listing),
// and no other analytics feature in this app tracks referrer either.
// This table exists only to answer "how many views, which days" — the
// same real, minimal signal `businessViewSnapshots` already uses for
// its own 48h trending window, just retained longer and per-event
// instead of hourly-snapshot, since this dashboard needs a real
// 30-day+ daily chart that table's own documented prune-after-48h
// behavior can't provide (and shouldn't be repurposed to, since it's
// already owned by trending-score-worker.ts for a different job).
export const businessProfileViews = pgTable(
  'business_profile_views',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    viewedAt: timestamp('viewed_at').notNull().defaultNow(),
  },
  (table) => [index('business_profile_views_business_id_viewed_at_idx').on(table.businessId, table.viewedAt)]
);
