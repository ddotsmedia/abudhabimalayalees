import { pgTable, uuid, text, jsonb, timestamp, index } from 'drizzle-orm/pg-core';
import { user } from './auth';

// Admin Panel Upgrade — one row per successful admin *mutation*, written
// automatically by adminProcedure's own middleware (src/server/trpc/trpc.ts),
// not by hand-instrumenting individual procedures. This gives blanket
// coverage of every existing and future admin mutation for free, at the
// cost of `action`/`entityType`/`entityId` being inferred generically from
// the tRPC path + input shape rather than hand-labeled per call site — see
// src/lib/admin-audit.ts for the inference logic and its documented limits.
// `changes` stores a size-capped, key-redacted snapshot of the raw input,
// not a real before/after diff (this app has no generic row-versioning to
// diff against). Failed mutations (thrown TRPCError) are never logged —
// this is an "admin did X" log, not a request log.
export const adminAuditLogs = pgTable(
  'admin_audit_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    adminId: text('admin_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    action: text('action').notNull(),
    entityType: text('entity_type'),
    entityId: text('entity_id'),
    changes: jsonb('changes'),
    ipAddress: text('ip_address'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('admin_audit_logs_admin_created_idx').on(table.adminId, table.createdAt),
    index('admin_audit_logs_action_idx').on(table.action),
    index('admin_audit_logs_entity_idx').on(table.entityType, table.entityId),
  ]
);
