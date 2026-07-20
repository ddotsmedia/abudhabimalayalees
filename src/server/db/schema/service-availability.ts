import { pgTable, uuid, integer, time, boolean, timestamp, unique, check, index } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { services } from './services';

// Business Directory Phase 2.2 — one row per (service, day-of-week),
// upserted by `business.setServiceAvailability`'s own "bulk set hours"
// (task 4), not accumulated. `dayOfWeek` matches JS's own
// `Date.getDay()` convention (0=Sunday..6=Saturday) rather than ISO
// (1=Monday..7=Sunday) — this value is computed from a plain `Date` on
// both the write side (the settings UI) and the read side
// (`getAvailableSlots` resolving a calendar date to a weekday), so
// matching the runtime's own native convention avoids a conversion step
// on every call. A day with no row (or `is_available: false`) is simply
// closed — `getAvailableSlots` returns no slots for it.
export const serviceAvailability = pgTable(
  'service_availability',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    serviceId: uuid('service_id')
      .notNull()
      .references(() => services.id, { onDelete: 'cascade' }),
    dayOfWeek: integer('day_of_week').notNull(),
    startTime: time('start_time').notNull(),
    endTime: time('end_time').notNull(),
    isAvailable: boolean('is_available').notNull().default(true),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    unique('service_availability_service_day_unique').on(table.serviceId, table.dayOfWeek),
    check('service_availability_day_of_week_range', sql`${table.dayOfWeek} >= 0 AND ${table.dayOfWeek} <= 6`),
    check('service_availability_time_order', sql`${table.endTime} > ${table.startTime}`),
    index('service_availability_service_id_idx').on(table.serviceId),
  ]
);
