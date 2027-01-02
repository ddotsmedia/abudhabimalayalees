import { pgTable, uuid, text, timestamp, varchar, unique, index } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { jobs } from './jobs';

const jobRef = () => uuid('job_id').notNull().references(() => jobs.id, { onDelete: 'cascade' });
const userRef = (name: string) => text(name).notNull().references(() => user.id, { onDelete: 'cascade' });

/** A member sent their network profile to the employer. */
export const jobApplications = pgTable(
  'job_applications',
  { id: uuid('id').primaryKey().defaultRandom(), jobId: jobRef(), userId: userRef('user_id'), createdAt: timestamp('created_at').notNull().defaultNow() },
  (t) => [unique('job_applications_once').on(t.jobId, t.userId), index('job_applications_user_idx').on(t.userId)]
);

export const jobReports = pgTable(
  'job_reports',
  { id: uuid('id').primaryKey().defaultRandom(), jobId: jobRef(), reporterId: userRef('reporter_id'), reason: varchar('reason', { length: 300 }).notNull(), createdAt: timestamp('created_at').notNull().defaultNow() },
  (t) => [unique('job_reports_once').on(t.jobId, t.reporterId)]
);

/** One alert per member. An empty value means any. */
export const jobAlerts = pgTable('job_alerts', {
  userId: userRef('user_id').primaryKey(),
  industry: varchar('industry', { length: 80 }).notNull().default(''),
  employmentType: varchar('employment_type', { length: 20 }).notNull().default(''),
});
