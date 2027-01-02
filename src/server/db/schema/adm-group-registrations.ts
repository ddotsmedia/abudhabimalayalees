import { pgTable, uuid, varchar, text, timestamp, serial } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { llhStatusEnum } from './enums';

// Public ADM group membership registration — distinct from the LLH
// hospital-partnership program (llh_registrations). No login required,
// no unique/dedupe field requested (unlike LLH's Emirates ID), so no DB
// unique constraint here. Reuses llh_status ('pending'/'contacted'/
// 'completed') rather than a new enum type — same exact workflow, no
// reason to duplicate the pg enum. See BLOCKERS.md.
export const admGroupRegistrations = pgTable('adm_group_registrations', {
  id: uuid('id').primaryKey().defaultRandom(),
  // Unique membership number, shown as ADM-00012. The database hands it out, so two people never get the same one.
  memberNo: serial('member_no').notNull().unique(),
  // The website account this membership belongs to, so the number is always in the profile. Empty for people without an account.
  userId: text('user_id').unique().references(() => user.id, { onDelete: 'set null' }),
  // The secret address behind the QR on the digital card. Says nothing about the person, and is not the member number.
  cardCode: uuid('card_code').notNull().unique().defaultRandom(),
  fullName: varchar('full_name', { length: 200 }).notNull(),
  whatsappNumber: varchar('whatsapp_number', { length: 20 }).notNull(),
  uaeLocation: varchar('uae_location', { length: 120 }).notNull(),
  keralaLocation: varchar('kerala_location', { length: 120 }).notNull(),
  profession: varchar('profession', { length: 150 }).notNull(),
  // Typed by the applicant. Empty for registrations made before these were asked.
  homeCountry: varchar('home_country', { length: 60 }),
  homeState: varchar('home_state', { length: 60 }),
  status: llhStatusEnum('status').notNull().default('pending'),
  submittedAt: timestamp('submitted_at').notNull().defaultNow(),
});
