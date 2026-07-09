import { pgTable, uuid, varchar, text, timestamp, integer, boolean } from 'drizzle-orm/pg-core';
import { user } from './auth';
import {
  jobTypeEnum,
  jobRemoteEnum,
  jobExperienceLevelEnum,
  jobSalaryPeriodEnum,
  jobApplyMethodEnum,
  jobStatusEnum,
} from './enums';

// Community job board — no existing table fits this (checked before
// building: posts/events/businesses all lack employment-specific fields
// like type/experience level/salary/apply method) — genuinely new,
// additive table. See BLOCKERS.md Phase 5 task 1.
//
// `area` is free text, matching the legacy Job.js `location` field
// (default 'Abu Dhabi', not restricted to an enum) — same reasoning as
// Phase 4's business `area` column.
export const jobs = pgTable('jobs', {
  id: uuid('id').primaryKey().defaultRandom(),
  posterId: text('poster_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 200 }).notNull(),
  company: varchar('company', { length: 200 }).notNull(),
  area: varchar('area', { length: 120 }).notNull().default('Abu Dhabi'),
  employmentType: jobTypeEnum('employment_type').notNull().default('full_time'),
  remoteType: jobRemoteEnum('remote_type').notNull().default('onsite'),
  industry: varchar('industry', { length: 80 }),
  experienceLevel: jobExperienceLevelEnum('experience_level').notNull().default('any'),
  skills: text('skills').array(),
  description: text('description').notNull(),
  salaryMin: integer('salary_min'),
  salaryMax: integer('salary_max'),
  salaryCurrency: varchar('salary_currency', { length: 10 }).notNull().default('AED'),
  salaryPeriod: jobSalaryPeriodEnum('salary_period').notNull().default('month'),
  salaryVisible: boolean('salary_visible').notNull().default(false),
  applyMethod: jobApplyMethodEnum('apply_method').notNull().default('internal'),
  applyEmail: varchar('apply_email', { length: 255 }),
  applyUrl: text('apply_url'),
  status: jobStatusEnum('status').notNull().default('published'),
  views: integer('views').notNull().default(0),
  expiresAt: timestamp('expires_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
