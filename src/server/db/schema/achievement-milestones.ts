import { pgTable, uuid, varchar, text, boolean, timestamp, unique, index } from 'drizzle-orm/pg-core';
import { members } from './members';
import { achievementTypeEnum } from './enums';

// Engagement Phase 5, re-prompted — Feature 3. A distinct, simpler
// system from the pre-existing `badges`/`member_badges` (Profile
// Enhancement Phase 2.6) — that one is a flexible, criteria-driven
// catalog (15 seeded badges, tiers, arbitrary future badges addable
// without a schema change); this one is a fixed 12-value enum of
// specific product milestones this task names literally, several of
// which (verification levels, trust-score thresholds, endorsements)
// postdate the badge catalog and have no equivalent badge at all. The
// two coexist deliberately — see BLOCKERS.md — not a replacement.
// `unique(memberId, type)` — each milestone type can only ever be
// achieved once per member (task's own "first X" framing for most
// types), same one-time-only semantics as member_badges.
export const achievementMilestones = pgTable(
  'achievement_milestones',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    type: achievementTypeEnum('type').notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    icon: varchar('icon', { length: 50 }),
    achievementDate: timestamp('achievement_date').notNull(),
    isFeatured: boolean('is_featured').notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    unique('achievement_milestones_member_type_unique').on(table.memberId, table.type),
    index('achievement_milestones_member_id_idx').on(table.memberId),
    index('achievement_milestones_created_at_idx').on(table.createdAt),
    index('achievement_milestones_is_featured_idx').on(table.isFeatured),
  ]
);
