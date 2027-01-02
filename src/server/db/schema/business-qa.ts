import { pgTable, uuid, text, timestamp, index, varchar } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { businesses } from './businesses';

// SEO Phase 7.2 — this table itself is an unbriefed but necessary
// prerequisite: the task presupposes a "business Q&A" feature (and a
// `/business-directory/[id]/qa` page) that doesn't exist anywhere in
// this schema — same "brief presupposes a feature that has to be built
// first" gap as Registration Phase 3.1's `registerBusiness` and SEO
// Phase 5.2's business logo upload. See BLOCKERS.md.
//
// One row per question, `answerText`/`answeredAt`/`answeredByUserId` a
// nullable triple on the SAME row rather than a second table — same
// "no threading concept, a reply is a nullable pair of columns on the
// row it replies to" precedent `business_reviews.ownerReplyText`/
// `owner_replied_at` already established for owner replies. Unanswered
// (`answerText IS NULL`) is the real, only moderation gate here — task
// 3's own "exclude unanswered questions" requirement, and there's no
// separate publish/moderation flag to duplicate that with. Only the
// business owner can answer (`answeredByUserId` always the owner in
// practice, enforced in the mutation, not the schema) — task 3's
// "official/business-answered... high quality" framing, not an
// open community-answered model.
export const businessQa = pgTable(
  'business_qa',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    askedByUserId: text('asked_by_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    question: text('question').notNull(),
    answerText: text('answer_text'),
    answeredByUserId: text('answered_by_user_id').references(() => user.id, { onDelete: 'set null' }),
    answeredAt: timestamp('answered_at'),
    // 'pending' | 'approved' | 'rejected'. An answered question is public only when an admin approved it.
    status: varchar('status', { length: 10 }).notNull().default('pending'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    // Backs `getQA`'s own `WHERE businessId = ... ORDER BY createdAt` —
    // the one real query shape both the public page and the owner's
    // pending-questions view need.
    index('business_qa_business_id_created_at_idx').on(table.businessId, table.createdAt),
  ]
);
