import { pgTable, uuid, varchar, text, boolean, timestamp, time, index } from 'drizzle-orm/pg-core';
import { members } from './members';
import { notificationTypeEnum } from './enums';

// Engagement Phase 5, re-prompted — Feature 4. One row per member
// (upserted, same "current settings snapshot" shape as every other
// per-member preferences table in this app). `quietHoursStart`/`End`
// use Postgres `time` (task's own literal "22:00" example, no date
// component) rather than timestamp — a quiet-hours window repeats every
// day, it isn't a one-time date range.
export const notificationPreferences = pgTable('notification_preferences', {
  id: uuid('id').primaryKey().defaultRandom(),
  memberId: uuid('member_id')
    .notNull()
    .unique()
    .references(() => members.id, { onDelete: 'cascade' }),
  endorsement: boolean('endorsement').notNull().default(true),
  profileView: boolean('profile_view').notNull().default(true),
  recommendation: boolean('recommendation').notNull().default(false),
  message: boolean('message').notNull().default(true),
  jobMatch: boolean('job_match').notNull().default(true),
  event: boolean('event').notNull().default(true),
  achievement: boolean('achievement').notNull().default(true),
  // Animations & Real-time Phase 1 — preference flag for the new
  // 'review' notification type (see enums.ts). Defaults true, same as
  // every other on-by-default type here.
  review: boolean('review').notNull().default(true),
  dailyDigest: boolean('daily_digest').notNull().default(false),
  weeklyDigest: boolean('weekly_digest').notNull().default(false),
  quietHoursStart: time('quiet_hours_start'),
  quietHoursEnd: time('quiet_hours_end'),
  timezone: varchar('timezone', { length: 50 }).notNull().default('Asia/Dubai'),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// `actorId` is nullable (a system-generated notification, e.g. a job
// match, has no acting member) — `actorName` is denormalized alongside
// it so the notification still reads correctly even if the actor's own
// member row is later deleted (same "snapshot the display text, don't
// rely on a live join" reasoning as profile_views' viewer fields).
// Soft-deleted (deletedAt), not hard-deleted, on member dismissal — same
// "keep a real audit trail" posture as skill_endorsements' revoke.
export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    type: notificationTypeEnum('type').notNull(),
    actorId: uuid('actor_id').references(() => members.id, { onDelete: 'set null' }),
    actorName: varchar('actor_name', { length: 255 }),
    title: varchar('title', { length: 255 }).notNull(),
    content: text('content'),
    link: text('link'),
    read: boolean('read').notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => [
    index('notifications_member_id_idx').on(table.memberId),
    index('notifications_type_idx').on(table.type),
    index('notifications_read_idx').on(table.read),
    index('notifications_created_at_idx').on(table.createdAt),
    index('notifications_member_read_created_idx').on(table.memberId, table.read, table.createdAt),
  ]
);
