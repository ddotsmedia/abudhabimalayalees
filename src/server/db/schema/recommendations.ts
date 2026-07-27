import { pgTable, uuid, varchar, text, numeric, boolean, timestamp, unique, index } from 'drizzle-orm/pg-core';
import { members } from './members';
import { recommendationTypeEnum } from './enums';

// Hyper-Personalization Phase 3.1 — one row per (member, type, target),
// upserted on every recompute (same "current state, not a log" shape as
// personality_profiles/profile_embeddings), not an append-only log —
// there's no per-computation identity requirement here, just "this
// member's current best recommendations." The unique constraint below
// is what makes the upsert-not-duplicate behavior possible; recompute
// deliberately never touches seen/dismissed on an existing row (see
// src/lib/recommendations/generate.ts) so a member's dismissal survives
// every future recompute instead of silently resurfacing.
//
// targetId is varchar (task's own literal column type), not a real FK —
// it's polymorphic (a job id, business id, member id, or event id
// depending on type), so it can't reference a single table the way
// every other FK in this schema does.
export const recommendations = pgTable(
  'recommendations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    type: recommendationTypeEnum('type').notNull(),
    targetId: varchar('target_id', { length: 255 }).notNull(),
    score: numeric('score', { precision: 5, scale: 2 }).notNull(),
    reason: text('reason'),
    seen: boolean('seen').notNull().default(false),
    dismissed: boolean('dismissed').notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    unique('recommendations_member_type_target_unique').on(table.memberId, table.type, table.targetId),
    index('recommendations_member_id_idx').on(table.memberId),
  ]
);
