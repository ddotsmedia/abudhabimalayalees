import { pgTable, uuid, text, timestamp, uniqueIndex, check } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { user } from './auth';
import { businesses } from './businesses';
import { badgeTypeEnum, verifiedByMethodEnum } from './enums';

// Registration Phase 4.1 — one row per (target, badge_type). `userId`
// (email/phone/linkedin — these verify a *person*, via the `user` auth
// table, not the `members` profile row) and `businessId` (license/
// business — these verify a *business*) are both nullable; exactly one
// is ever set for a given row, backstopped by the CHECK below rather
// than just trusted at the app layer, same "double coverage" pattern as
// classified_ratings' rating-range constraint. The two partial unique
// indexes (not one plain composite unique, since a row only ever has
// one of the two target columns populated) stop a target from
// accumulating two rows for the same badge type — this table is
// upserted into, never blindly inserted into on every re-check.
export const verificationBadges = pgTable(
  'verification_badges',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id').references(() => user.id, { onDelete: 'cascade' }),
    businessId: uuid('business_id').references(() => businesses.id, { onDelete: 'cascade' }),
    badgeType: badgeTypeEnum('badge_type').notNull(),
    verifiedAt: timestamp('verified_at').notNull().defaultNow(),
    verifiedByMethod: verifiedByMethodEnum('verified_by_method').notNull(),
    expiresAt: timestamp('expires_at'),
  },
  (table) => [
    check(
      'verification_badges_exactly_one_target',
      sql`((${table.userId} IS NOT NULL)::int + (${table.businessId} IS NOT NULL)::int) = 1`
    ),
    uniqueIndex('verification_badges_user_badge_unique').on(table.userId, table.badgeType).where(sql`${table.userId} IS NOT NULL`),
    uniqueIndex('verification_badges_business_badge_unique').on(table.businessId, table.badgeType).where(sql`${table.businessId} IS NOT NULL`),
  ]
);
