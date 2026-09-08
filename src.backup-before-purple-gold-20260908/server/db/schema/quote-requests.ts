import { pgTable, uuid, integer, text, timestamp, index } from 'drizzle-orm/pg-core';
import { products } from './products';
import { members } from './members';
import { quoteUrgencyEnum } from './enums';

// Business Directory Phase 9.2 — RFQ (request-for-quote) flow for the
// B2B product catalog Business Directory Phase 9.1 built. The task's
// own literal migration spec is followed field-for-field: `productId`
// (which product a buyer wants a quote for), `buyerMemberId` (the real
// `members` profile row, resolved from `ctx.userId` the same way
// `service_bookings.memberId` is — see that table's own header comment
// for the identical reasoning), `quantity`, `urgency`, `notes`. No
// status column here — task 3's own "pending/received/accepted"
// buckets are a derived view over whether any `quotes` row exists for
// this request and whether one is accepted, not stored state on this
// row (see quotes.ts's own `isAccepted` and quotesRouter.getMyQuoteRequests'
// own comment). See BLOCKERS.md #154.
export const quoteRequests = pgTable(
  'quote_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    buyerMemberId: uuid('buyer_member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    quantity: integer('quantity').notNull(),
    urgency: quoteUrgencyEnum('urgency').notNull().default('standard'),
    notes: text('notes'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('quote_requests_product_id_idx').on(table.productId),
    index('quote_requests_buyer_member_id_idx').on(table.buyerMemberId),
  ]
);
