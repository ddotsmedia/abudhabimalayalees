import { pgTable, uuid, varchar, text, timestamp, integer, boolean, index } from 'drizzle-orm/pg-core';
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
  // PWA & Rich Text Phase 3 — sanitized rich-text HTML from the new
  // shared RichTextEditor, additive alongside `description` (kept as
  // the HTML-stripped plain-text mirror — `buildJobPostingSchema`
  // (src/lib/schema.ts) reads `description` directly for JSON-LD,
  // which must stay plain text per schema.org's own spec, so it needs
  // no changes).
  descriptionHtml: text('description_html'),
  salaryMin: integer('salary_min'),
  salaryMax: integer('salary_max'),
  salaryCurrency: varchar('salary_currency', { length: 10 }).notNull().default('AED'),
  salaryPeriod: jobSalaryPeriodEnum('salary_period').notNull().default('month'),
  salaryVisible: boolean('salary_visible').notNull().default(false),
  applyMethod: jobApplyMethodEnum('apply_method').notNull().default('internal'),
  applyEmail: varchar('apply_email', { length: 255 }),
  applyUrl: text('apply_url'),
  /** +9715XXXXXXXX, for applying on WhatsApp or by call. Shown to signed-in visitors. */
  applyPhone: varchar('apply_phone', { length: 16 }),
  status: jobStatusEnum('status').notNull().default('published'),
  views: integer('views').notNull().default(0),
  expiresAt: timestamp('expires_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => [
  // SEO Phase 7.9 -- `jobs` had zero indexes beyond the PK before this
  // phase. `list`'s real filter+sort shape is exactly this: `eq(jobs.
  // status, 'published')` (plus a not-expired guard and optional
  // employmentType/industry/area) `ORDER BY jobs.createdAt DESC`. The
  // brief's literal `jobs(status, posted_at)` doesn't match this
  // schema -- there is no `posted_at` column, `created_at` is the real
  // one both the listing query and "my postings" (`orderBy(desc(jobs.
  // createdAt))`) actually sort by.
  index('jobs_status_created_at_idx').on(table.status, table.createdAt),
]);
