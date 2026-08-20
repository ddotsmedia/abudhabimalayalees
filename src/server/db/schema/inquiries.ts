import { pgTable, uuid, varchar, text, timestamp, index } from 'drizzle-orm/pg-core';
import { businesses } from './businesses';
import { products } from './products';
import { members } from './members';
import { inquirySourceEnum, inquiryOutcomeEnum } from './enums';

// Business Directory Phase 11.3 -- a general lead-capture inquiry,
// genuinely distinct from Business Directory Phase 9.2's own
// `quote_requests` (that flow is B2B-RFQ-specific -- always tied to a
// product, requires a signed-in `members` profile, and carries
// quantity/urgency fields this brief never asks for). This is the
// broader "Contact Supplier" CTA task 1 describes: works from any
// business's own page (not just a product's), and works for an
// anonymous visitor -- task 3's own "required: email + message +
// phone" implies no login is needed, so `name`/`email`/`phone`/
// `company` are captured directly on the row rather than resolved
// from a `members` profile the submitter might not have.
// `productId`/`memberId` are both nullable per task 1's own "product_id
// optional, member_id optional" -- `memberId` is auto-resolved
// server-side from `ctx.userId` when the submitter happens to be
// signed in (never trusted as a raw client input), null otherwise.
export const inquiries = pgTable(
  'inquiries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    productId: uuid('product_id').references(() => products.id, { onDelete: 'set null' }),
    memberId: uuid('member_id').references(() => members.id, { onDelete: 'set null' }),
    name: varchar('name', { length: 200 }).notNull(),
    email: varchar('email', { length: 120 }).notNull(),
    phone: varchar('phone', { length: 40 }).notNull(),
    company: varchar('company', { length: 200 }),
    message: text('message').notNull(),
    // Task 5's "business dashboard shows inquiry source" -- which page
    // the CTA was opened from, real referrer-derived signal (see
    // `InquiryButton`'s own comment), not a guess.
    source: inquirySourceEnum('source').notNull().default('business_page'),
    // FEATURE: Business Analytics Dashboard — owner-set outcome, the
    // real basis for a conversion rate (see enums.ts's own comment).
    outcome: inquiryOutcomeEnum('outcome').notNull().default('pending'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    // Backs `inquiries.getInquiries`'s own per-business, newest-first
    // paginated list -- the only query this table serves.
    index('inquiries_business_id_created_at_idx').on(table.businessId, table.createdAt),
    index('inquiries_product_id_idx').on(table.productId),
  ]
);
