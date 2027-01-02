import { pgTable, uuid, text, timestamp, jsonb, index } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { admGroupRegistrations } from './adm-group-registrations';

// Knowing a member's name and WhatsApp number is not proof of being that member. Linking an account or changing
// details on that alone waits here until an admin has checked with the member.
export const memberRequests = pgTable('member_requests', {
  id: uuid('id').primaryKey().defaultRandom(),
  kind: text('kind', { enum: ['link', 'edit'] }).notNull(),
  registrationId: uuid('registration_id').notNull().references(() => admGroupRegistrations.id, { onDelete: 'cascade' }),
  // The account asking to be linked. Empty for a change sent without signing in.
  userId: text('user_id').references(() => user.id, { onDelete: 'cascade' }),
  changes: jsonb('changes').$type<Record<string, string>>(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (t) => [index('member_requests_registration_idx').on(t.registrationId)]);
