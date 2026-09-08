import { pgTable, uuid, text, timestamp, jsonb, check } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { members } from './members';
import { businesses } from './businesses';
import { documentVaultTypeEnum } from './enums';

// One entry per access — downloadDocument (vault.ts router) appends here,
// getDocuments (a list view) deliberately does not, so browsing the vault
// doesn't spam the audit trail admin.auditVaultAccess reads.
export type VaultAccessLogEntry = {
  userId: string;
  action: 'download';
  accessedAt: string;
  ip: string;
};

// Registration Phase 4.4 — encrypted document vault, spanning both a
// member's own profile and any business they own. `memberId`/`businessId`
// are both nullable with exactly one ever set, same pattern as
// verification_badges (Phase 4.1) and compliance_audits (Phase 4.3) —
// backstopped by the CHECK below, not just trusted at the app layer.
//
// `fileUrl` stores the *encrypted* storage path (AES-256-GCM via
// src/lib/vault-encryption.ts), not the plaintext /uploads/... URL every
// other upload table in this app stores — the raw bytes on disk are
// unencrypted (same as every other upload here, see BLOCKERS.md), but the
// path itself is unreadable without VAULT_ENCRYPTION_KEY even with raw DB
// access. `fileHash` (sha256 of the plaintext bytes) is stored unencrypted
// since a hash reveals nothing about the file's location or contents, and
// existing purely for integrity verification, not confidentiality.
// `encryptionKeyId` records which key version encrypted a given row so a
// future key rotation can tell old rows apart — see vault-encryption.ts.
export const documentVault = pgTable(
  'document_vault',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id').references(() => members.id, { onDelete: 'cascade' }),
    businessId: uuid('business_id').references(() => businesses.id, { onDelete: 'cascade' }),
    documentType: documentVaultTypeEnum('document_type').notNull(),
    fileUrl: text('file_url').notNull(),
    fileHash: text('file_hash').notNull(),
    encryptionKeyId: text('encryption_key_id').notNull(),
    uploadedAt: timestamp('uploaded_at').notNull().defaultNow(),
    expiresAt: timestamp('expires_at'),
    accessLog: jsonb('access_log').$type<VaultAccessLogEntry[]>().notNull().default([]),
  },
  (table) => [
    check(
      'document_vault_exactly_one_target',
      sql`((${table.memberId} IS NOT NULL)::int + (${table.businessId} IS NOT NULL)::int) = 1`
    ),
  ]
);
