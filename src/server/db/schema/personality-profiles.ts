import { pgTable, uuid, jsonb, timestamp } from 'drizzle-orm/pg-core';
import { members } from './members';
import { workStyleEnum, communicationStyleEnum } from './enums';

// Profile Enhancement Phase 2.4 — one row per member, upserted on every
// (re)submission rather than a growing history log, same "current state,
// not a log" shape as compliance_audits/document-vault's own per-member
// singleton rows. `values`/`strengths` are the top-3 string arrays
// src/lib/personality/scoring.ts computes server-side; `quizAnswers` is
// the raw 15-answer array that score was computed from, kept so a future
// change to the scoring/label logic can be re-applied to existing rows
// without re-administering the quiz.
export type QuizAnswerRecord = { questionId: string; optionKey: string };

export const personalityProfiles = pgTable('personality_profiles', {
  id: uuid('id').primaryKey().defaultRandom(),
  memberId: uuid('member_id')
    .notNull()
    .unique()
    .references(() => members.id, { onDelete: 'cascade' }),
  workStyle: workStyleEnum('work_style').notNull(),
  communicationStyle: communicationStyleEnum('communication_style').notNull(),
  values: jsonb('values').$type<string[]>().notNull(),
  strengths: jsonb('strengths').$type<string[]>().notNull(),
  quizAnswers: jsonb('quiz_answers').$type<QuizAnswerRecord[]>().notNull(),
  completedAt: timestamp('completed_at').notNull().defaultNow(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
