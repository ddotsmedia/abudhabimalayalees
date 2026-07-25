// Profile Enhancement Phase 2.6 — every criteria `type` maps to exactly
// one real, already-existing signal in this schema. See definitions.ts
// for which of the 15 seeded badges uses which, and BLOCKERS.md for the
// full reconciliation of the brief's own literal descriptions (several
// name systems — connections, mentorship, login streaks — that don't
// exist anywhere in this app) against what's actually computable.
export type BadgeCriteria =
  | { type: 'verification_badges'; requires: ('email' | 'phone')[] }
  | { type: 'classifieds_count'; threshold: number }
  | { type: 'reviews_written'; threshold: number }
  | { type: 'conversation_partners'; threshold: number; role: 'any' | 'seller' }
  | { type: 'seller_rating'; minAvgRating: number; minRatings: number }
  | { type: 'business_owner'; threshold: number }
  | { type: 'jobs_posted'; threshold: number }
  | { type: 'events_organized'; threshold: number }
  | { type: 'early_adopter'; rank: number }
  | { type: 'profile_completeness'; threshold: number }
  | { type: 'skills_count'; threshold: number }
  | { type: 'active_recency'; minAccountAgeDays: number; maxDaysSinceLogin: number }
  | { type: 'total_activities'; threshold: number };
