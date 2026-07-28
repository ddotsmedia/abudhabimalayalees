import { pgTable, uuid, varchar, text, jsonb, timestamp } from 'drizzle-orm/pg-core';
import { members } from './members';

// Hyper-Personalization Phase 3.4 — one row per member, overwritten on
// each (re)generation rather than an append-only log, same "current
// snapshot, not a history" shape as profile_ai_suggestions (Profile
// Enhancement Phase 1.1) — the weekly rate limit in members.ts's
// generateCareerSuggestions means there's never more than one useful
// snapshot in flight at a time anyway.
export type SuggestedCareerRole = {
  title: string;
  description: string;
  requiredSkills: string[];
  timeline: string;
  // Re-prompted UI spec (2026-07-29) — both optional/nullable so a
  // career_suggestions row generated before this change (no migration,
  // jsonb columns are schema-on-read) still parses fine; the UI treats
  // their absence as "if available," same as every other optional
  // display field in this app.
  growthPotential?: 'high' | 'medium' | 'low' | null;
  salaryRange?: string | null;
};

export type CareerSkillGap = {
  skill: string;
  // Re-prompted UI spec's own literal 3-tier taxonomy (critical/high/
  // medium, no "low") replaces the original high/medium/low — 'low' is
  // kept in the union so a pre-existing row's old value still renders
  // (mapped to the same visual treatment as 'medium') rather than
  // crashing on an unrecognized value.
  importance: 'critical' | 'high' | 'medium' | 'low';
  learningResources: string[];
  // Optional: absent on any row generated before this change.
  whyItMatters?: string | null;
};

export const careerSuggestions = pgTable('career_suggestions', {
  id: uuid('id').primaryKey().defaultRandom(),
  memberId: uuid('member_id')
    .notNull()
    .unique()
    .references(() => members.id, { onDelete: 'cascade' }),
  currentRole: varchar('current_role', { length: 255 }),
  suggestedRoles: jsonb('suggested_roles').$type<SuggestedCareerRole[]>().notNull().default([]),
  skillGaps: jsonb('skill_gaps').$type<CareerSkillGap[]>().notNull().default([]),
  actionPlan: text('action_plan'),
  generatedAt: timestamp('generated_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
