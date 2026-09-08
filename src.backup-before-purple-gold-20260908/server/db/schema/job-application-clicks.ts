import { pgTable, uuid, timestamp, index } from 'drizzle-orm/pg-core';
import { members } from './members';
import { jobs } from './jobs';

// Profile Enhancement Phase 1.5 task 1's `jobs_applied` — this app has
// no application-tracking of any kind (`jobs.applyMethod`/`applyUrl`/
// `applyEmail` describe HOW to apply, via an external redirect or
// mailto: link with zero JS involved — confirmed by reading
// `/jobs/[id]/page.tsx` directly, no "apply" mutation or applicant
// table exists anywhere). Building a real application-management
// system (resumes, statuses, employer inbox) would be a far bigger
// feature than one scoring input warrants. This tracks "clicked
// Apply," the same apply-click-as-intent-signal convention many job
// boards use when they don't run their own ATS — a real, honest,
// minimal signal, NOT a record of a confirmed application. See
// BLOCKERS.md.
export const jobApplicationClicks = pgTable(
  'job_application_clicks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    jobId: uuid('job_id')
      .notNull()
      .references(() => jobs.id, { onDelete: 'cascade' }),
    clickedAt: timestamp('clicked_at').notNull().defaultNow(),
  },
  (table) => [index('job_application_clicks_member_clicked_idx').on(table.memberId, table.clickedAt)]
);
