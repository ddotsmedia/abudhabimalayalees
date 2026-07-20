import { pgTable, uuid, date, time, timestamp, uniqueIndex, index } from 'drizzle-orm/pg-core';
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
