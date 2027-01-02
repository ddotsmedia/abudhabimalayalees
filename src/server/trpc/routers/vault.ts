import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { desc, eq, or } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { createTRPCRouter, protectedProcedure } from '@/server/trpc/trpc';
import { documentVault, members, businesses } from '@/server/db/schema';
import { DOCUMENT_VAULT_TYPE_VALUES } from '@/server/db/schema/enums';
import type { VaultAccessLogEntry } from '@/server/db/schema/document-vault';
import { savePrivateFile, PrivateUploadError, signedPrivateUrl, MIME_DOC, MIME_DOCX } from '@/lib/private-storage';
import { encryptVaultString, decryptVaultString, hashVaultBuffer } from '@/lib/vault-encryption';

const MAX_VAULT_UPLOAD_BYTES = 15 * 1024 * 1024;

// Broader than Phase 3.1's license upload (JPEG/PNG only) since a
// document vault genuinely needs PDFs and office docs, but still a
// bounded allowlist rather than the brief's literal "accepts any file
// type" — accepting arbitrary content types (including executables) into
// a document store would be a real security regression this app hasn't
// taken anywhere else. See BLOCKERS.md.
const ACCEPTED_VAULT_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const;

async function resolveOwnMemberId(db: typeof Db, userId: string): Promise<string> {
  const [row] = await db.select({ id: members.id }).from(members).where(eq(members.userId, userId)).limit(1);
  if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile before using the document vault' });
  return row.id;
}

async function assertOwnsBusiness(db: typeof Db, businessId: string, userId: string): Promise<void> {
  const [row] = await db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, businessId)).limit(1);
  if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
  if (row.ownerId !== userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });
}

// Shared ownership check for downloadDocument — a vault row's owner is
// whoever owns the member/business it's attached to, resolved via the
// same exactly-one-target shape the schema itself enforces.
async function assertOwnsDocument(db: typeof Db, documentId: string, userId: string) {
  const [doc] = await db.select().from(documentVault).where(eq(documentVault.id, documentId)).limit(1);
  if (!doc) throw new TRPCError({ code: 'NOT_FOUND', message: 'Document not found' });

  if (doc.memberId) {
    const [member] = await db.select({ userId: members.userId }).from(members).where(eq(members.id, doc.memberId)).limit(1);
    if (!member || member.userId !== userId) throw new TRPCError({ code: 'FORBIDDEN' });
  } else if (doc.businessId) {
    const [business] = await db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, doc.businessId)).limit(1);
    if (!business || business.ownerId !== userId) throw new TRPCError({ code: 'FORBIDDEN' });
  } else {
    throw new TRPCError({ code: 'FORBIDDEN' });
  }

  return doc;
}

const targetInput = z.union([
  z.object({ target: z.literal('member') }),
  z.object({ target: z.literal('business'), businessId: z.string().uuid() }),
]);

export const vaultRouter = createTRPCRouter({
  // Uploads (base64, same client-side pattern as businesses.uploadLicense)
  // to the existing storage adapter, then encrypts the returned storage
  // path — not the raw file bytes — before it ever reaches the DB. The
  // bytes on disk are exactly as protected as every other upload this app
  // stores (i.e. not encrypted at rest); the encryption here is on the
  // pointer to them, matching the brief's own literal "encrypt file_url"
  // instruction. See BLOCKERS.md.
  uploadDocument: protectedProcedure
    .input(
      z
        .object({
          documentType: z.enum(DOCUMENT_VAULT_TYPE_VALUES),
          expiresAt: z.string().trim().optional(),
          file: z.object({
            filename: z.string().trim().min(1).max(255),
            contentType: z.enum(ACCEPTED_VAULT_TYPES),
            dataBase64: z.string().min(1),
          }),
        })
        .and(targetInput)
    )
    .mutation(async ({ ctx, input }) => {
      let memberId: string | null = null;
      let businessId: string | null = null;
      if (input.target === 'member') {
        memberId = await resolveOwnMemberId(ctx.db, ctx.userId);
      } else {
        await assertOwnsBusiness(ctx.db, input.businessId, ctx.userId);
        businessId = input.businessId;
      }

      const buffer = Buffer.from(input.file.dataBase64, 'base64');
      if (buffer.length === 0) throw new TRPCError({ code: 'BAD_REQUEST', message: 'File is empty' });
      if (buffer.length > MAX_VAULT_UPLOAD_BYTES) {
        throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'File must be 15MB or smaller' });
      }

      let plainUrl: string;
      try {
        plainUrl = (await savePrivateFile(buffer, { folder: 'vault', maxBytes: MAX_VAULT_UPLOAD_BYTES, allowed: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', MIME_DOC, MIME_DOCX] })).ref;
      } catch (e) {
        if (e instanceof PrivateUploadError) throw new TRPCError({ code: e.status === 413 ? 'PAYLOAD_TOO_LARGE' : 'BAD_REQUEST', message: e.message });
        throw e;
      }
      const fileHash = hashVaultBuffer(buffer);
      const { ciphertext, keyId } = encryptVaultString(plainUrl);

      const [doc] = await ctx.db
        .insert(documentVault)
        .values({
          memberId,
          businessId,
          documentType: input.documentType,
          fileUrl: ciphertext,
          fileHash,
          encryptionKeyId: keyId,
          expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        })
        .returning({
          id: documentVault.id,
          documentType: documentVault.documentType,
          uploadedAt: documentVault.uploadedAt,
          expiresAt: documentVault.expiresAt,
        });

      return doc;
    }),

  // Scoped to whatever the caller owns — their own member row (if any)
  // plus every business they own — same "no id-based lookup, structurally
  // can't reach another owner's rows" shape as members.updateOwnProfile.
  // Decrypts fileUrl for display but doesn't touch accessLog: browsing the
  // list isn't "access" for audit purposes, only downloadDocument is.
  getDocuments: protectedProcedure.query(async ({ ctx }) => {
    const [memberRow] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
    const ownedBusinesses = await ctx.db.select({ id: businesses.id }).from(businesses).where(eq(businesses.ownerId, ctx.userId));

    const conditions = [];
    if (memberRow) conditions.push(eq(documentVault.memberId, memberRow.id));
    for (const business of ownedBusinesses) conditions.push(eq(documentVault.businessId, business.id));
    if (conditions.length === 0) return [];

    const rows = await ctx.db
      .select()
      .from(documentVault)
      .where(or(...conditions))
      .orderBy(desc(documentVault.uploadedAt));

    return rows.map((row) => ({
      id: row.id,
      documentType: row.documentType,
      fileUrl: signedPrivateUrl(decryptVaultString(row.fileUrl), ctx.userId),
      fileHash: row.fileHash,
      uploadedAt: row.uploadedAt,
      expiresAt: row.expiresAt,
    }));
  }),

  // The audited "real" access — appends to accessLog before returning the
  // decrypted URL, so admin.auditVaultAccess has a genuine record of who
  // downloaded what and when, not just who could have.
  downloadDocument: protectedProcedure
    .input(z.object({ documentId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const doc = await assertOwnsDocument(ctx.db, input.documentId, ctx.userId);

      const entry: VaultAccessLogEntry = {
        userId: ctx.userId,
        action: 'download',
        accessedAt: new Date().toISOString(),
        ip: ctx.clientIp,
      };
      await ctx.db
        .update(documentVault)
        .set({ accessLog: [...doc.accessLog, entry] })
        .where(eq(documentVault.id, doc.id));

      return { fileUrl: signedPrivateUrl(decryptVaultString(doc.fileUrl), ctx.userId) ?? '' };
    }),
});
