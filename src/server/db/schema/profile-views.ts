import { pgTable, uuid, varchar, text, integer, timestamp, index } from 'drizzle-orm/pg-core';
import { members } from './members';

// Engagement Phase 5, re-prompted — Feature 1. Distinct from the
// pre-existing `member_view_log` (Profile Enhancement Phase 1.5, one
// anonymous row per view, no viewer identity — that table exists purely
// to make `profile_views_30d` a genuine windowed count for engagement
// scoring, and is left untouched). This table is the real, new ask: a
// full "who viewed you" feed needs the viewer's identity captured at
// view time. Denormalized viewer snapshot fields (name/occupation/
// photo/verification level) rather than a live join — the "who viewed
// you" list should keep showing what the viewer looked like *at the
// time of the view*, and a join would also break for an anonymous
// (logged-out) viewer, who has no member row to join against at all.
export const profileViews = pgTable(
  'profile_views',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    viewerMemberId: uuid('viewer_member_id').references(() => members.id, { onDelete: 'set null' }),
    viewedMemberId: uuid('viewed_member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    viewedAt: timestamp('viewed_at').notNull().defaultNow(),
    viewerName: varchar('viewer_name', { length: 255 }),
    viewerOccupation: varchar('viewer_occupation', { length: 255 }),
    viewerPhotoUrl: text('viewer_photo_url'),
    viewerVerificationLevel: integer('viewer_verification_level'),
  },
  (table) => [
    index('profile_views_viewer_member_id_idx').on(table.viewerMemberId),
    index('profile_views_viewed_member_id_idx').on(table.viewedMemberId),
    index('profile_views_viewed_at_idx').on(table.viewedAt),
    index('profile_views_viewed_member_viewed_at_idx').on(table.viewedMemberId, table.viewedAt),
  ]
);
