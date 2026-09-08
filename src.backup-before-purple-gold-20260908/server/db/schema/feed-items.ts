import { pgTable, uuid, varchar, numeric, timestamp, unique, index } from 'drizzle-orm/pg-core';
import { members } from './members';
import { feedItemTypeEnum } from './enums';

// Hyper-Personalization Phase 3.3 — one row per (member, type, item),
// upserted on every regenerate, same "current state, not a log" shape
// as recommendations (Phase 3.1). The unique constraint below is what
// makes that upsert-not-duplicate behavior possible.
//
// Unlike `recommendations`, this table has no `dismissed` concept —
// task 1's own literal column list is just id/member_id/item_type/
// item_id/relevance_score/reason/created_at/seen_at, and the feed is
// framed as a fresh daily digest (task 4's "regenerate ... daily"), not
// a durably-curated list a member prunes over time. `seen_at` is a
// pure read marker (task 5's infinite-scroll UI marks each card seen
// once rendered) — regenerate is free to drop a previously-seen item
// that no longer scores in the new top 50; nothing here mirrors
// recommendations' "a dismissal must never resurface" guarantee. See
// BLOCKERS.md.
//
// `itemId` is varchar (task's own literal column type), not a real FK —
// polymorphic across 6 different source tables depending on `itemType`,
// same reasoning as recommendations.targetId.
export const feedItems = pgTable(
  'feed_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    itemType: feedItemTypeEnum('item_type').notNull(),
    itemId: varchar('item_id', { length: 255 }).notNull(),
    relevanceScore: numeric('relevance_score', { precision: 5, scale: 2 }).notNull(),
    reason: varchar('reason', { length: 500 }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    seenAt: timestamp('seen_at'),
  },
  (table) => [
    unique('feed_items_member_type_item_unique').on(table.memberId, table.itemType, table.itemId),
    index('feed_items_member_id_idx').on(table.memberId),
  ]
);
