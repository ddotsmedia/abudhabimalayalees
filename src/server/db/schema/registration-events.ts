import { index, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { user } from './auth';

// What admins did with each registration: moved to a list (with a reason when rejected), a private note, or a WhatsApp message.
// Kept apart from the registration tables so the public forms never depend on it. Admin eyes only.
export const registrationEvents = pgTable(
  'registration_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    kind: varchar('kind', { length: 10 }).notNull(), // 'group' | 'llh'
    registrationId: uuid('registration_id').notNull(),
    action: varchar('action', { length: 20 }).notNull(), // a status, 'note' or 'message'
    text: varchar('text', { length: 500 }),
    adminId: text('admin_id').references(() => user.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('registration_events_reg_idx').on(t.kind, t.registrationId, t.createdAt)]
);
