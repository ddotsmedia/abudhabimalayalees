import { pgTable, uuid, integer, timestamp } from 'drizzle-orm/pg-core';
import { members } from './members';
import { churnRiskEnum } from './enums';

// Profile Enhancement Phase 1.5 task 1 — one row per member, upserted on
// each recompute (same "current snapshot, not a history" shape as
// Phase 1.1's profile_ai_suggestions), not an append-only log like Phase
// 1.4's profile_strength_log: the brief's own column list has no
// per-computation identity (no separate score-at-time-T concept), just
// "this member's current numbers."
//
// `connectionsAdded` from the brief's own literal spec was renamed to
// `conversationsStarted` — no connections/follow system exists anywhere
// in this app (confirmed absent; Registration Phase 7.4's discovery
// feature already dropped "mutual connections" for the same reason).
// Substituted with the closest real interpersonal-engagement signal
// this schema actually has: new buyer/seller conversations (Classifieds
// Phase 9.1) started with this member in the scoring window. Renamed
// rather than keeping the brief's misleading column name — see
// BLOCKERS.md.
export const profileEngagementMetrics = pgTable('profile_engagement_metrics', {
  id: uuid('id').primaryKey().defaultRandom(),
  memberId: uuid('member_id')
    .notNull()
    .unique()
    .references(() => members.id, { onDelete: 'cascade' }),
  profileViews30d: integer('profile_views_30d').notNull().default(0),
  conversationsStarted: integer('conversations_started').notNull().default(0),
  jobsApplied: integer('jobs_applied').notNull().default(0),
  classifiedsViews: integer('classifieds_views').notNull().default(0),
  lastLogin: timestamp('last_login'),
  engagementScore: integer('engagement_score').notNull().default(0),
  churnRisk: churnRiskEnum('churn_risk').notNull().default('low'),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
