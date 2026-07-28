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
};

export type CareerSkillGap = {
  skill: string;
  importance: 'high' | 'medium' | 'low';
  learningResources: string[];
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
