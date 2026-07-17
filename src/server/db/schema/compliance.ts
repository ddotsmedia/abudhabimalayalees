import { pgTable, uuid, text, timestamp, boolean, uniqueIndex, check } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { user } from './auth';
import { members } from './members';
import { businesses } from './businesses';
import { complianceCheckTypeEnum, complianceStatusEnum } from './enums';

// Registration Phase 4.3 — one row per (target, check_type), upserted on
// every audit run rather than a growing history log: `last_checked_at`/
// `next_check_at` (task 1's own naming) describes "the current state of
// this one check," not a log of past runs. Same nullable-pair-plus-CHECK
// "exactly one target" shape as verification_badges (Phase 4.1) —
// `memberId` for the two member-level checks (pii_protection,
// contact_accuracy), `businessId` for the two business-level ones
// (license_current, business_hours). See admin.ts's runComplianceAudit
// for which check goes with which target type.
export const complianceAudits = pgTable(
  'compliance_audits',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id').references(() => members.id, { onDelete: 'cascade' }),
    businessId: uuid('business_id').references(() => businesses.id, { onDelete: 'cascade' }),
    complianceCheckType: complianceCheckTypeEnum('compliance_check_type').notNull(),
    status: complianceStatusEnum('status').notNull(),
    lastCheckedAt: timestamp('last_checked_at').notNull().defaultNow(),
    nextCheckAt: timestamp('next_check_at').notNull(),
  },
  (table) => [
    check(
      'compliance_audits_exactly_one_target',
      sql`((${table.memberId} IS NOT NULL)::int + (${table.businessId} IS NOT NULL)::int) = 1`
    ),
    uniqueIndex('compliance_audits_member_check_unique').on(table.memberId, table.complianceCheckType).where(sql`${table.memberId} IS NOT NULL`),
    uniqueIndex('compliance_audits_business_check_unique').on(table.businessId, table.complianceCheckType).where(sql`${table.businessId} IS NOT NULL`),
  ]
);

// Registration Phase 4.3 — privacy-policy/data-processing agreement
// acceptance, one row per user. Two separate booleans (not one combined
// "agreed to everything" flag) since task 1's own field list keeps them
// distinct — a user could in principle accept one and not the other,
// even though the /complete-profile UI (task 3) always presents and
// requires both together.
export const userComplianceStatus = pgTable('user_compliance_status', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id')
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: 'cascade' }),
  hasAgreedToPrivacyPolicy: boolean('has_agreed_to_privacy_policy').notNull().default(false),
  hasAgreedToDataProcessing: boolean('has_agreed_to_data_processing').notNull().default(false),
  agreedAt: timestamp('agreed_at'),
});
