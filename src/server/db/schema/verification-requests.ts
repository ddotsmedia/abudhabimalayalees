import { pgTable, uuid, text, timestamp, index } from 'drizzle-orm/pg-core';
import { members } from './members';
import { user } from './auth';
import { identityVerificationTypeEnum, identityVerificationStatusEnum } from './enums';

// Advanced Security Phase 4.1 — one row per identity-verification
// submission (Emirates ID/passport for 'document', an employment letter
// for 'professional'). `reviewedBy` mirrors businesses.verifiedByAdminId's
// existing shape (text referencing user.id, nullable until an admin acts).
// `documentUrl` is a plain storage-adapter path (uploaded via the same
// src/lib/storage.ts uploadBuffer every other file upload in this app
// uses), NOT encrypted like document_vault (Phase 4.4) — the task's own
// literal column name is `document_url`, not a ciphertext-style field, and
// building the vault's AES-256-GCM path here would be a bigger, unbriefed
// change than this task warrants. A member wanting encryption-at-rest for
// a copy of the same document already has that via /profile/vault. See
// BLOCKERS.md.
export const verificationRequests = pgTable(
  'verification_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    verificationType: identityVerificationTypeEnum('verification_type').notNull(),
    status: identityVerificationStatusEnum('status').notNull().default('pending'),
    documentUrl: text('document_url'),
    adminNotes: text('admin_notes'),
    reviewedBy: text('reviewed_by').references(() => user.id, { onDelete: 'set null' }),
    reviewedAt: timestamp('reviewed_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    // Advanced Security Phase 4, re-prompted — task's own "verification
    // expires after 1 year." Set only on approval (admin.reviewVerification),
    // only for document/professional (the only types this table's own
    // submit flow ever creates a row for — see IDENTITY_VERIFICATION_TYPE_VALUES'
    // own comment on why email/phone never reach this table at all).
    expiresAt: timestamp('expires_at'),
  },
  (table) => [
    index('verification_requests_member_id_idx').on(table.memberId),
    index('verification_requests_status_idx').on(table.status),
    index('verification_requests_created_at_idx').on(table.createdAt),
    index('verification_requests_expires_at_idx').on(table.expiresAt),
  ]
);
