import { pgTable, uuid, integer, timestamp, index } from 'drizzle-orm/pg-core';
import { members } from './members';
import { trustTierEnum } from './enums';

// Advanced Security Phase 4, re-prompted — Feature 4. One row per
// member, upserted on every recompute (same "current snapshot, not a
// history" shape as career_suggestions/profile_engagement_metrics), not
// an append-only log — there's no per-computation identity requirement,
// just "this member's current trust standing." `finalScore`/`tier` are
// stored (not purely derived at read time) so the leaderboard query can
// sort/paginate in SQL without recomputing every member's score per
// request.
export const profileTrustScores = pgTable(
  'profile_trust_scores',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .unique()
      .references(() => members.id, { onDelete: 'cascade' }),
    baseScore: integer('base_score').notNull().default(0),
    verificationLevelBonus: integer('verification_level_bonus').notNull().default(0),
    endorsementBonus: integer('endorsement_bonus').notNull().default(0),
    referenceBonus: integer('reference_bonus').notNull().default(0),
    activityBonus: integer('activity_bonus').notNull().default(0),
    engagementBonus: integer('engagement_bonus').notNull().default(0),
    finalScore: integer('final_score').notNull().default(0),
    tier: trustTierEnum('tier').notNull().default('Newcomer'),
    lastUpdated: timestamp('last_updated').notNull().defaultNow(),
  },
  (table) => [index('profile_trust_scores_last_updated_idx').on(table.lastUpdated), index('profile_trust_scores_final_score_idx').on(table.finalScore)]
);
