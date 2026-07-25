import { pgTable, uuid, varchar, text, date, boolean, timestamp, check, index } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { members } from './members';
import { timelineEntryTypeEnum } from './enums';

// Profile Enhancement Phase 2.5 — one row per career/education/award/
// etc. entry, many per member (unlike personality_profiles' one-row-
// per-member shape). `company`/`location`/`description` are nullable —
// only `title`/`startDate`/`type` are always meaningful across all 5
// entry types (an 'award' entry has no real "company," a 'certification'
// may have no "location"). `endDate` is nullable + CHECK-backstopped:
// required unless `isCurrent` is true, same "double coverage" pattern
// (zod at the tRPC boundary, CHECK in the DB) as members.profileHandle's
// format constraint.
export const careerTimeline = pgTable(
  'career_timeline',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 200 }).notNull(),
    company: varchar('company', { length: 200 }),
    location: varchar('location', { length: 200 }),
    startDate: date('start_date').notNull(),
    endDate: date('end_date'),
    isCurrent: boolean('is_current').notNull().default(false),
    description: text('description'),
    type: timelineEntryTypeEnum('type').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    check('career_timeline_end_date_required', sql`${table.isCurrent} = true OR ${table.endDate} IS NOT NULL`),
    check('career_timeline_end_date_after_start', sql`${table.endDate} IS NULL OR ${table.endDate} >= ${table.startDate}`),
    // getTimeline's own `WHERE member_id = ... ORDER BY start_date DESC`
    // — leading column matches the filter, trailing matches the sort.
    index('career_timeline_member_id_start_date_idx').on(table.memberId, table.startDate),
  ]
);
