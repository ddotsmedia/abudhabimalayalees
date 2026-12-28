import { boolean, index, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { user } from './auth';

// Professional Network. A member opts in; only approved members with a shown profile can see the others. No phone or email is stored here.
export const networkProfiles = pgTable(
  'network_profiles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id').notNull().unique().references(() => user.id, { onDelete: 'cascade' }),
    displayName: varchar('display_name', { length: 80 }).notNull(),
    jobTitle: varchar('job_title', { length: 100 }).notNull(),
    industry: varchar('industry', { length: 40 }).notNull(),
    area: varchar('area', { length: 40 }).notNull(),
    skills: varchar('skills', { length: 300 }).notNull().default(''),
    experience: varchar('experience', { length: 20 }).notNull(),
    lookingForWork: boolean('looking_for_work').notNull().default(false),
    hiring: boolean('hiring').notNull().default(false),
    helpCv: boolean('help_cv').notNull().default(false),
    helpMentoring: boolean('help_mentoring').notNull().default(false),
    helpCareer: boolean('help_career').notNull().default(false),
    visible: boolean('visible').notNull().default(false),
    /** 'pending' | 'approved' | 'rejected' */
    status: varchar('status', { length: 10 }).notNull().default('pending'),
    note: varchar('note', { length: 400 }),
    /** Set on approval and kept through later edits, so editing does not lock a member out. Cleared on rejection. */
    approvedAt: timestamp('approved_at'),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [index('network_profiles_status_idx').on(t.status, t.updatedAt)]
);
