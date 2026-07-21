import { pgTable, uuid, numeric, integer, varchar, boolean, timestamp, index } from 'drizzle-orm/pg-core';
import { quoteRequests } from './quote-requests';
import { businesses } from './businesses';

// Business Directory Phase 9.2 — a supplier's response to a
// `quote_requests` row. `supplierId` is the task's own generically-
// named "supplier_id" resolved to what it actually has to reference:
// whichever `businesses.id` owns the product the quote request
// targets (not a user id) — `businesses.respondToQuote` validates
// `business.ownerId === ctx.userId` the same way every other
// owner-only business mutation in this router does before inserting.
// `unitPrice`/`totalPrice` are both independent supplier inputs, not
// one derived from the other (`unit_price * quantity` doesn't always
// equal a real quoted total once bulk discounts or delivery are
// folded in) — same "numeric(10,2)" precision as `products.unitPrice`
// for the former; `totalPrice` gets one extra digit of scale
// (`numeric(12,2)`) since a bulk order total can exceed a single
// unit's typical range. `isAccepted` (task's own literal column) is
// flipped by the new `quotes.acceptQuote` mutation (unbriefed but
// necessary — task 3's compare view implies an accept action the
// brief's own procedure list never names); accepting one quote does
// nothing to sibling quotes on the same request — simplest correct
// behavior, no rejection-cascade the brief never asked for. See
// BLOCKERS.md #154.
export const quotes = pgTable(
  'quotes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    quoteRequestId: uuid('quote_request_id')
      .notNull()
      .references(() => quoteRequests.id, { onDelete: 'cascade' }),
    supplierId: uuid('supplier_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    unitPrice: numeric('unit_price', { precision: 10, scale: 2 }).notNull(),
    totalPrice: numeric('total_price', { precision: 12, scale: 2 }).notNull(),
    validityDays: integer('validity_days').notNull(),
    paymentTerms: varchar('payment_terms', { length: 200 }),
    deliveryTimeDays: integer('delivery_time_days'),
    isAccepted: boolean('is_accepted').notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('quotes_quote_request_id_idx').on(table.quoteRequestId),
    index('quotes_supplier_id_idx').on(table.supplierId),
  ]
);
