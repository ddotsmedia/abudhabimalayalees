import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, desc, eq } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { createTRPCRouter, protectedProcedure } from '@/server/trpc/trpc';
import { members, verificationRequests } from '@/server/db/schema';
import { savePrivateFile, PrivateUploadError } from '@/lib/private-storage';
import { recomputeMemberVerificationLevel } from '@/lib/member-verification-level';

const MAX_DOCUMENT_UPLOAD_BYTES = 15 * 1024 * 1024;
// Same allowlist as vault.ts's own ACCEPTED_VAULT_TYPES — a photo or scan
// of an Emirates ID/passport/employment letter, not arbitrary file types.
const ACCEPTED_DOCUMENT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const;

// Only 'document' (Emirates ID/passport) and 'professional' (employment)
// require this submit-a-document-for-review flow — email/phone are
// already fully automatic elsewhere, see enums.ts's own comment on
// IDENTITY_VERIFICATION_TYPE_VALUES.
const SUBMITTABLE_TYPES = ['document', 'professional'] as const;

async function resolveOwnMemberId(db: typeof Db, userId: string): Promise<string> {
  const [row] = await db.select({ id: members.id }).from(members).where(eq(members.userId, userId)).limit(1);
  if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile before requesting verification' });
  return row.id;
}

export const verificationRouter = createTRPCRouter({
  // Task 3's "upload doc + type." Blocks a second submission while one of
  // the same type is still pending — an already-rejected or already-
  // approved request doesn't block a fresh submission (a rejected member
  // can re-submit with better documentation; an approved one can renew
  // an expired ID), only a genuinely in-flight review does.
  submitRequest: protectedProcedure
    .input(
      z.object({
        verificationType: z.enum(SUBMITTABLE_TYPES),
        file: z.object({
          filename: z.string().trim().min(1).max(255),
          contentType: z.enum(ACCEPTED_DOCUMENT_TYPES),
          dataBase64: z.string().min(1),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const memberId = await resolveOwnMemberId(ctx.db, ctx.userId);

      const [pending] = await ctx.db
        .select({ id: verificationRequests.id })
        .from(verificationRequests)
        .where(and(eq(verificationRequests.memberId, memberId), eq(verificationRequests.verificationType, input.verificationType), eq(verificationRequests.status, 'pending')))
        .limit(1);
      if (pending) {
        throw new TRPCError({ code: 'CONFLICT', message: 'You already have a pending request of this type awaiting review' });
      }

      const buffer = Buffer.from(input.file.dataBase64, 'base64');
      if (buffer.length === 0) throw new TRPCError({ code: 'BAD_REQUEST', message: 'File is empty' });
      if (buffer.length > MAX_DOCUMENT_UPLOAD_BYTES) {
        throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'File must be 15MB or smaller' });
      }

      let documentUrl: string;
      try {
        documentUrl = (await savePrivateFile(buffer, { folder: 'verification', maxBytes: MAX_DOCUMENT_UPLOAD_BYTES, allowed: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] })).ref;
      } catch (e) {
        if (e instanceof PrivateUploadError) throw new TRPCError({ code: e.status === 413 ? 'PAYLOAD_TOO_LARGE' : 'BAD_REQUEST', message: e.message });
        throw e;
      }

      const [request] = await ctx.db
        .insert(verificationRequests)
        .values({ memberId, verificationType: input.verificationType, documentUrl })
        .returning();

      return request;
    }),

  // Serves both the /profile/verify "current level + next steps" header
  // and the submission history list in one call — the page needs both
  // facts together, and a member's level can change even without a new
  // submission (email/phone verified elsewhere), so it's recomputed live
  // on every read rather than only trusted from the stored column.
  getMyRequests: protectedProcedure.query(async ({ ctx }) => {
    const memberId = await resolveOwnMemberId(ctx.db, ctx.userId);
    const verificationLevel = await recomputeMemberVerificationLevel(ctx.db, memberId);

    const requests = await ctx.db
      .select()
      .from(verificationRequests)
      .where(eq(verificationRequests.memberId, memberId))
      .orderBy(desc(verificationRequests.createdAt));

    return { verificationLevel, requests };
  }),

  // Advanced Security Phase 4, re-prompted — task's own "only member can
  // cancel own pending request." A pending row is simply deleted (not
  // marked 'rejected', which would misleadingly imply admin action) so
  // the same-type resubmit path immediately re-opens.
  cancelRequest: protectedProcedure
    .input(z.object({ requestId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const memberId = await resolveOwnMemberId(ctx.db, ctx.userId);
      const [deleted] = await ctx.db
        .delete(verificationRequests)
        .where(and(eq(verificationRequests.id, input.requestId), eq(verificationRequests.memberId, memberId), eq(verificationRequests.status, 'pending')))
        .returning({ id: verificationRequests.id });
      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'No pending request found to cancel' });
      return { success: true };
    }),
});
