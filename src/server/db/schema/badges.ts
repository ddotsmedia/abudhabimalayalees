import { pgTable, uuid, varchar, text, jsonb, timestamp, unique, index } from 'drizzle-orm/pg-core';
import { members } from './members';
import { badgeCategoryEnum, badgeTierEnum } from './enums';
import type { BadgeCriteria } from '@/lib/badges/criteria';

// Profile Enhancement Phase 2.6 task 1 — the badge catalog, one row per
// definable achievement (15 seeded via `pnpm db:seed:badges`, same
// named-idempotent-seed-script pattern as `db:seed:skills`/
// `db:seed:businesses` — not the forbidden bare `pnpm db:seed`).
// `criteria` is a typed discriminated union (src/lib/badges/criteria.ts)
// read by the award engine to decide who qualifies — see that file for
// why each of the 15 badges' literal brief description was mapped to a
// REAL, already-existing signal in this schema (several — "connections,"
// "helped members," a true login streak — have no backing system in
// this app at all and were substituted with the closest real proxy,
// same reconciliation Profile Enhancement Phase 1.5's own
// `conversationsStarted` column already established for an identical
// "no connections/follow system exists" gap).
export const badges = pgTable('badges', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 100 }).notNull().unique(),
  description: text('description').notNull(),
  icon: varchar('icon', { length: 50 }).notNull(),
  category: badgeCategoryEnum('category').notNull(),
  tier: badgeTierEnum('tier').notNull(),
  criteria: jsonb('criteria').$type<BadgeCriteria>().notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// One row per (member, badge) they've actually earned — never deleted,
// `earnedAt` is the permanent record of when the award engine granted
// it. `metadata` carries the real measured value at award time (e.g.
// `{ skillCount: 11 }`) so a later, stricter re-tuning of a badge's
// threshold doesn't retroactively make an already-earned badge's own
// award-time context unrecoverable.
export const memberBadges = pgTable(
  'member_badges',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    badgeId: uuid('badge_id')
      .notNull()
      .references(() => badges.id, { onDelete: 'cascade' }),
    earnedAt: timestamp('earned_at').notNull().defaultNow(),
    metadata: jsonb('metadata'),
  },
  (table) => [
    // A badge can only ever be earned once per member — the award
    // engine's own `onConflictDoNothing` target.
    unique('member_badges_member_badge_unique').on(table.memberId, table.badgeId),
    index('member_badges_member_id_idx').on(table.memberId),
  ]
);
