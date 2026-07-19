import { pgTable, uuid, text, timestamp } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { emailCampaignTypeEnum } from './enums';

// Registration Phase 8.5 task 1. One row per email actually sent, not
// per enqueue attempt — a job that's skipped (profile already crossed
// 50%, or the user unsubscribed) writes no row at all, same "log the
// real outcome, not the intent" pattern as this app's other audit-style
// tables. `openedAt`/`clickedAt` are schema'd per this migration's own
// literal spec but nothing in this phase wires open/click tracking (no
// pixel, no redirect wrapper around the links in the email body) —
// future work, see BLOCKERS.md.
export const emailCampaignLogs = pgTable('email_campaign_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  campaignType: emailCampaignTypeEnum('campaign_type').notNull(),
  sentAt: timestamp('sent_at').notNull().defaultNow(),
  openedAt: timestamp('opened_at'),
  clickedAt: timestamp('clicked_at'),
});
