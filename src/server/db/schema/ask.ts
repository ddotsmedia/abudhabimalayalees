import { index, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { user } from './auth';

// "Ask the community". A question or an answer is public only with status 'approved', and never with a name.
// The text stays when an account is deleted; then nothing says who wrote it.
const own = () => ({
  ownerId: text('owner_id').references(() => user.id, { onDelete: 'set null' }),
  /** 'pending' | 'approved' | 'rejected' */
  status: varchar('status', { length: 10 }).notNull().default('pending'),
  /** Why an admin said no. The writer reads it. */
  note: varchar('note', { length: 400 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const communityQuestions = pgTable(
  'community_questions',
  { id: uuid('id').primaryKey().defaultRandom(), slug: varchar('slug', { length: 120 }).notNull().unique(), title: varchar('title', { length: 160 }).notNull(), details: varchar('details', { length: 2000 }).notNull().default(''), topic: varchar('topic', { length: 40 }).notNull(), ...own() },
  (t) => [index('community_questions_status_idx').on(t.status, t.createdAt), index('community_questions_owner_idx').on(t.ownerId)]
);

export const communityAnswers = pgTable(
  'community_answers',
  { id: uuid('id').primaryKey().defaultRandom(), questionId: uuid('question_id').notNull().references(() => communityQuestions.id, { onDelete: 'cascade' }), text: varchar('text', { length: 3000 }).notNull(), ...own() },
  (t) => [index('community_answers_question_idx').on(t.questionId, t.status, t.createdAt), index('community_answers_status_idx').on(t.status, t.createdAt), index('community_answers_owner_idx').on(t.ownerId)]
);
