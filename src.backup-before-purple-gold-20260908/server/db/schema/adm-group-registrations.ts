import { pgTable, uuid, varchar, timestamp } from 'drizzle-orm/pg-core';
import { llhStatusEnum } from './enums';

// Public ADM group membership registration — distinct from the LLH
// hospital-partnership program (llh_registrations). No login required,
// no unique/dedupe field requested (unlike LLH's Emirates ID), so no DB
// unique constraint here. Reuses llh_status ('pending'/'contacted'/
// 'completed') rather than a new enum type — same exact workflow, no
// reason to duplicate the pg enum. See BLOCKERS.md.
export const admGroupRegistrations = pgTable('adm_group_registrations', {
  id: uuid('id').primaryKey().defaultRandom(),
  fullName: varchar('full_name', { length: 200 }).notNull(),
  whatsappNumber: varchar('whatsapp_number', { length: 20 }).notNull(),
  uaeLocation: varchar('uae_location', { length: 120 }).notNull(),
  keralaLocation: varchar('kerala_location', { length: 120 }).notNull(),
  profession: varchar('profession', { length: 150 }).notNull(),
  status: llhStatusEnum('status').notNull().default('pending'),
  submittedAt: timestamp('submitted_at').notNull().defaultNow(),
});
