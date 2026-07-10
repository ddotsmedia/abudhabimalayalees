import { pgTable, uuid, varchar, text, date, timestamp } from 'drizzle-orm/pg-core';
import { llhStatusEnum, llhGenderEnum } from './enums';

// Registrations of community interest in the LLH hospital-partnership
// program. No legacy source exists for this — the old site was fully
// removed from the VPS before this feature was built (see BLOCKERS.md).
// Field list confirmed directly with the user rather than guessed.
// Public submission (no login required, like a lead-capture form) —
// no user FK, unlike jobs/events/businesses which require a signed-in
// creator.
export const llhRegistrations = pgTable('llh_registrations', {
  id: uuid('id').primaryKey().defaultRandom(),
  fullName: varchar('full_name', { length: 200 }).notNull(),
  emiratesId: varchar('emirates_id', { length: 40 }).notNull(),
  phone: varchar('phone', { length: 40 }).notNull(),
  email: varchar('email', { length: 255 }),
  dateOfBirth: date('date_of_birth'),
  gender: llhGenderEnum('gender'),
  area: varchar('area', { length: 120 }),
  notes: text('notes'),
  status: llhStatusEnum('status').notNull().default('pending'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
