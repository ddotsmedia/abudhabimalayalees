import { pgTable, uuid, varchar, text, timestamp, index } from 'drizzle-orm/pg-core';
import { businesses } from './businesses';

// Business Directory Phase 8.3 -- unbriefed but necessary prerequisite,
// same precedent as Phase 1.2 building business_reviews from scratch
// before it could add moderation columns to it (see BLOCKERS.md #151).
// This phase's own task 1 needs a real 'number of certifications'
// credential to count, and the next queued phase (8.4, 'enhance Phase
// 3.1 certifications') presupposes a base certifications table exists
// -- it didn't, so this is the minimal base table 8.4 will extend.
// Deliberately small: id, businessId, name, issuer, logoUrl,
// expiryDate, createdAt only -- category coloring, expiry warnings,
// and reordering are explicitly 8.4's job, not this phase's. 8.4 should
// extend this exact table (a certificateCategory enum + a
// displayPriority integer column), not build a second one.
export const certifications = pgTable(
  'certifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 200 }).notNull(),
    issuer: varchar('issuer', { length: 200 }),
    logoUrl: text('logo_url'),
    expiryDate: timestamp('expiry_date'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    // getCredentialsSummary own count(*) and getCertifications own
    // list, both scoped to one business at a time.
    index('certifications_business_id_idx').on(table.businessId),
  ]
);
