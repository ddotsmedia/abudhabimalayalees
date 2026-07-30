import { pgTable, uuid, text, integer, timestamp } from 'drizzle-orm/pg-core';
import { newsletterCampaignStatusEnum } from './enums';

// Admin Panel Upgrade — a standalone broadcast list, deliberately not
// derived from `user`/`members`: an admin can import external leads
// (CSV) that never sign up for an account, and a real member can
// unsubscribe from the newsletter independently of `user.emailNotifications`
// (which gates the *existing* lifecycle emails only). `email` is the
// only required identity — `memberUserId` is a best-effort backlink when
// the subscriber happens to also be a real user, not a join key anything
// else depends on.
export const newsletterSubscribers = pgTable('newsletter_subscribers', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  name: text('name'),
  source: text('source').notNull().default('admin'),
  memberUserId: text('member_user_id'),
  subscribedAt: timestamp('subscribed_at').notNull().defaultNow(),
  unsubscribedAt: timestamp('unsubscribed_at'),
});

// One row per broadcast. `recipientCount`/`openCount` are aggregate
// counters, not a per-recipient send/open ledger — `openCount` is
// incremented by a public 1x1-pixel route on every hit (best-effort,
// can overcount on link-preview prefetchers/multiple opens by design,
// same disclosed-limitation posture as this app's other engagement
// counters, e.g. `businesses.views`).
export const newsletterCampaigns = pgTable('newsletter_campaigns', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  subject: text('subject').notNull(),
  bodyHtml: text('body_html').notNull(),
  status: newsletterCampaignStatusEnum('status').notNull().default('draft'),
  recipientCount: integer('recipient_count').notNull().default(0),
  openCount: integer('open_count').notNull().default(0),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  sentAt: timestamp('sent_at'),
});
