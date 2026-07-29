import { pgTable, uuid, varchar, text, numeric, timestamp, unique, index, check } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { members } from './members';
import { referenceRequestStatusEnum } from './enums';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

// Advanced Security Phase 4, re-prompted — Feature 3. `token` is the
// public, unauthenticated `/reference/{token}` page's only credential —
// generated server-side (32 hex chars, see referee.submitReference's own
// comment), never guessable. `submittedBy` is nullable: task's own "from
// a non-member (email only)" scenario means most referees never have a
// members row at all, same nullable-owner shape as businesses.ownerId.
export const referenceRequests = pgTable(
  'reference_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    refereeEmail: varchar('referee_email', { length: 255 }).notNull(),
    refereeName: varchar('referee_name', { length: 255 }),
    status: referenceRequestStatusEnum('status').notNull().default('pending'),
    token: varchar('token', { length: 255 }).notNull().unique(),
    submittedBy: uuid('submitted_by').references(() => members.id, { onDelete: 'set null' }),
    submittedAt: timestamp('submitted_at'),
    referenceText: text('reference_text'),
    rating: numeric('rating', { precision: 2, scale: 1 }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    expiresAt: timestamp('expires_at')
      .notNull()
      .default(sql`(now() + interval '30 days')`),
  },
  (table) => [
    unique('reference_requests_member_referee_unique').on(table.memberId, table.refereeEmail),
    index('reference_requests_member_id_idx').on(table.memberId),
    index('reference_requests_status_idx').on(table.status),
    index('reference_requests_expires_at_idx').on(table.expiresAt),
    check('reference_requests_rating_range', sql`${table.rating} is null or (${table.rating} >= 1 and ${table.rating} <= 5)`),
  ]
);

export { THIRTY_DAYS_MS };
