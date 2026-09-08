import { pgTable, uuid, date, time, text, varchar, boolean, timestamp, uniqueIndex, index } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { services } from './services';
import { members } from './members';
import { serviceBookingStatusEnum } from './enums';

// Business Directory Phase 2.2 — task 1's own literal "member_id FK":
// the community `members` profile row, not the auth `user` row
// directly (same distinction `member_skills.memberId` already draws
// elsewhere in this schema) — `member.bookService` resolves the
// caller's `ctx.userId` to their `members.id` before inserting. New
// bookings start `pending` (task 1's own first enum value) rather than
// immediately `confirmed`: this reads more naturally as "reserved,
// awaiting the business's acknowledgement" than an unconditional
// auto-confirm, and `getAvailableSlots` already treats `pending` the
// same as `confirmed` for blocking a slot (see that procedure's own
// comment) — the distinction only matters for the business's own
// booking-management view. The partial unique index is the real
// double-booking guard: it backstops the same check `bookService`
// already does at the application layer, excluding `cancelled` rows so
// a freed-up slot can be rebooked.
//
// Business Directory Phase 2.3 — task 1 says "add status enum
// pending/confirmed/cancelled/completed," but `serviceBookingStatusEnum`
// already has exactly those 4 values (Phase 2.2, just declared in a
// different order — Postgres enum member order isn't semantically
// significant here, and reordering an existing enum's labels is real
// migration risk for zero behavioral gain) — nothing to add for that
// part. `reminderSent` (task's own literal singular column) can't track
// two independent milestones ("24h before" and "1h before" both need
// their own send-once guard, per task 2's own `reminderBooking`
// description) — split into two booleans instead of one.
// `bookingConfirmationNumber` is generated once at booking time
// (`generateConfirmationNumber` in `members.ts`) and is genuinely
// globally unique, not per-service — a real confirmation number a
// member would quote back to the business shouldn't collide across
// unrelated bookings just because two different businesses happened to
// generate the same short code.
export const serviceBookings = pgTable(
  'service_bookings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    serviceId: uuid('service_id')
      .notNull()
      .references(() => services.id, { onDelete: 'cascade' }),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    bookingDate: date('booking_date', { mode: 'string' }).notNull(),
    startTime: time('start_time').notNull(),
    endTime: time('end_time').notNull(),
    status: serviceBookingStatusEnum('status').notNull().default('pending'),
    customerNotes: text('customer_notes'),
    appointmentNotes: text('appointment_notes'),
    reminder24hSent: boolean('reminder_24h_sent').notNull().default(false),
    reminder1hSent: boolean('reminder_1h_sent').notNull().default(false),
    bookingConfirmationNumber: varchar('booking_confirmation_number', { length: 20 }).notNull().unique(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('service_bookings_service_date_time_unique')
      .on(table.serviceId, table.bookingDate, table.startTime)
      .where(sql`${table.status} != 'cancelled'`),
    index('service_bookings_service_id_booking_date_idx').on(table.serviceId, table.bookingDate),
    index('service_bookings_member_id_idx').on(table.memberId),
  ]
);
