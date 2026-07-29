import { pgTable, uuid, varchar, timestamp, uniqueIndex, index, check } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { members } from './members';

// Engagement Phase 5, re-prompted — Feature 2. `skill` is stored as
// plain varchar (task's own literal column type), matched against the
// endorsed member's own `member_skills`/`skills` join by name at the
// tRPC boundary rather than a real FK — same "polymorphic/loosely-typed
// by design" reasoning as recommendations.targetId. Soft-deleted (not
// hard-deleted) on revoke so a member's endorsement history survives a
// re-endorse — the partial unique index (deleted_at IS NULL only)
// is what makes "restore instead of insert a duplicate" possible.
export const skillEndorsements = pgTable(
  'skill_endorsements',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    endorserMemberId: uuid('endorser_member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    endorsedMemberId: uuid('endorsed_member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    skill: varchar('skill', { length: 255 }).notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => [
    uniqueIndex('skill_endorsements_endorser_endorsed_skill_unique')
      .on(table.endorserMemberId, table.endorsedMemberId, table.skill)
      .where(sql`${table.deletedAt} IS NULL`),
    check('skill_endorsements_no_self_endorse', sql`${table.endorserMemberId} != ${table.endorsedMemberId}`),
    index('skill_endorsements_endorsed_member_created_idx').on(table.endorsedMemberId, table.createdAt),
    index('skill_endorsements_endorser_member_id_idx').on(table.endorserMemberId),
  ]
);
