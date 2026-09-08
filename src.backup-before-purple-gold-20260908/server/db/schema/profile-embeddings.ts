import { pgTable, uuid, text, varchar, timestamp } from 'drizzle-orm/pg-core';
import { members } from './members';

// Profile Enhancement Phase 2.7 — one row per member, upserted on every
// recompute (same 'current state, not a log' shape as
// personality_profiles/document-vault). embeddingVector is a JSON-encoded
// array of TF-IDF weights over the shared corpus vocabulary computed by
// src/lib/profile-embeddings/recompute.ts; embeddingSource records how it
// was produced ('tfidf' today) so a future phase swapping in a real
// embedding model doesn't have to guess which rows are stale. See
// BLOCKERS.md.
export const profileEmbeddings = pgTable('profile_embeddings', {
  id: uuid('id').primaryKey().defaultRandom(),
  memberId: uuid('member_id')
    .notNull()
    .unique()
    .references(() => members.id, { onDelete: 'cascade' }),
  embeddingVector: text('embedding_vector').notNull(),
  embeddingSource: varchar('embedding_source', { length: 20 }).notNull().default('tfidf'),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
