import { pgTable, uuid, integer, jsonb, timestamp, index } from 'drizzle-orm/pg-core';
import { members } from './members';

// Profile Enhancement Phase 1.4 task 1 — real append-only log (unlike
// Phase 1.1's profile_ai_suggestions, which overwrites in place): a
// history of computed scores is what lets the milestone-email check
// (task 5) tell "just crossed 50%" from "has been at 62% for weeks"
// without a separate dedicated tracking column. `calculateStrength`
// only inserts a new row when the live score actually differs from the
// most recent logged one, not on every read — see profile-strength.ts.
export type ProfileStrengthBreakdown = {
  photo: number;
  bio: number;
  skills: number;
  education: number;
  experience: number;
  social: number;
};

export const profileStrengthLog = pgTable(
  'profile_strength_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    score: integer('score').notNull(),
    breakdown: jsonb('breakdown').$type<ProfileStrengthBreakdown>().notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [index('profile_strength_log_member_created_idx').on(table.memberId, table.createdAt)]
);
