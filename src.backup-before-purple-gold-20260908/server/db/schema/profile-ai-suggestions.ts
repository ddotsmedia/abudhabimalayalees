import { pgTable, uuid, varchar, timestamp, jsonb } from 'drizzle-orm/pg-core';
import { members } from './members';

// Profile Enhancement Phase 1.1 — one row per member, overwritten on each
// (re)generation rather than an append-only log: task 5's "regenerate
// weekly... recompute as profile evolves" describes a single current
// snapshot, not a history a UI would ever page through — same "upsert,
// don't accumulate" shape as seller_performance (Classifieds Phase 8.2).
export type ProfileSuggestionField = 'professionalSummary' | 'bio' | 'interestsAreas' | 'skills' | 'photo' | 'socialLinks';

export type ProfileSuggestion = {
  id: string;
  field: ProfileSuggestionField;
  title: string;
  message: string;
  // Only free-text member columns can be auto-filled directly; skills/
  // photo/socialLinks are relational or binary data Claude can't dictate
  // a literal value for, so suggestedText stays null for those and the UI
  // links to the relevant section instead. See BLOCKERS.md.
  suggestedText: string | null;
  applied: boolean;
};

export const profileAiSuggestions = pgTable('profile_ai_suggestions', {
  id: uuid('id').primaryKey().defaultRandom(),
  memberId: uuid('member_id')
    .notNull()
    .unique()
    .references(() => members.id, { onDelete: 'cascade' }),
  suggestions: jsonb('suggestions').$type<ProfileSuggestion[]>().notNull().default([]),
  model: varchar('model', { length: 100 }),
  generatedAt: timestamp('generated_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
