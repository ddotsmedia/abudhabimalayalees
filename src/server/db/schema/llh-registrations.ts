import { pgTable, uuid, varchar, timestamp } from 'drizzle-orm/pg-core';
import { llhStatusEnum } from './enums';
import { admGroupRegistrations } from './adm-group-registrations';

// Registrations of community interest in the LLH hospital-partnership
// program. No legacy source exists for this — the old site was fully
// removed from the VPS before this feature was built (see BLOCKERS.md).
// Public submission (no login required, like a lead-capture form) —
// no user FK, unlike jobs/events/businesses which require a signed-in
// creator.
//
// Corrected field set (2026-07-10) — the real requirement is exactly
// these 5 fields, no more: email/date_of_birth/gender/notes were dropped
// (table was empty, confirmed via row count before dropping — no real
// submitted data lost), and the old single `area` field split into
// uae_location/kerala_location. `emiratesIdNumber` carries a DB-level
// unique constraint, not just an app-level pre-check, so a race between
// two concurrent submissions can't both land — see BLOCKERS.md.
export const llhRegistrations = pgTable(
  'llh_registrations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    // The group member this card application belongs to. Empty for applications made before membership numbers.
    groupRegistrationId: uuid('group_registration_id').references(() => admGroupRegistrations.id, { onDelete: 'set null' }),
    fullName: varchar('full_name', { length: 200 }).notNull(),
    whatsappNumber: varchar('whatsapp_number', { length: 20 }).notNull(),
    // NOTE: DB column `emirates_id_number` (now nullable, migration 0105) is deliberately absent here: the app no longer
    // collects, reads or writes Emirates IDs. The column and its unique constraint are dropped in the separate purge migration.
    uaeLocation: varchar('uae_location', { length: 120 }).notNull(),
    keralaLocation: varchar('kerala_location', { length: 120 }).notNull(),
    status: llhStatusEnum('status').notNull().default('pending'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  }
);
