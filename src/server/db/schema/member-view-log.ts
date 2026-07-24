import { pgTable, uuid, timestamp, index } from 'drizzle-orm/pg-core';
import { members } from './members';

// Profile Enhancement Phase 1.5 task 1 — `members.views` (Registration
// Phase 7.4) is a single lifetime running counter with no per-event
// timestamp, so a genuine "views in the last 30 days" cannot be derived
// from it (same documented limitation as `classifieds.viewCount`, see
// classifieds.ts). This is the minimal real prerequisite: one row per
// `members.getById` call, inserted alongside that existing counter
// increment (not replacing it) — additive, insert-only, no relation to
// the lifetime counter's own semantics. See BLOCKERS.md.
export const memberViewLog = pgTable(
  'member_view_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    viewedAt: timestamp('viewed_at').notNull().defaultNow(),
  },
  (table) => [index('member_view_log_member_viewed_idx').on(table.memberId, table.viewedAt)]
);
