import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';
import { APIError } from 'better-auth/api';
import { createTRPCRouter, protectedProcedure, publicProcedure } from '@/server/trpc/trpc';
import { auth } from '@/lib/auth';
import { user, members } from '@/server/db/schema';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';
import { isWhatsAppConfigured } from '@/lib/whatsapp';
import { isSmsConfigured } from '@/lib/sms';
import { SUPPORTED_RESUME_MIME_TYPES, parseResumeFile } from '@/lib/resume-parser';
import { savePrivateFile, PrivateUploadError, signedPrivateUrl, MIME_DOCX } from '@/lib/private-storage';

const uaePhoneSchema = z
  .string()
  .regex(/^\+971[0-9]{9}$/, 'Enter a valid UAE phone number in +971XXXXXXXXX format');

const SEND_LIMIT = 3;
const SEND_WINDOW_SECONDS = 60;

// Advanced Professional Registration Form — resumes cost a real Claude
// Haiku call each; a resume is realistically uploaded once or twice per
// signup, not repeatedly, so this is a generous ceiling against abuse
// rather than a real per-user usage cap.
const PARSE_RESUME_LIMIT = 5;
const PARSE_RESUME_WINDOW_SECONDS = 60 * 60;
const MAX_RESUME_BYTES = 8 * 1024 * 1024;

export const authRouter = createTRPCRouter({
  // Thin wrapper around Better Auth's `phone-number` plugin rather than a
  // direct client call to its own endpoint (Registration Phase 1.3): the
  // plugin's built-in rate limit is a flat 10/60s across all its routes
  // (not configurable in this version), so the brief's specific "3/min"
  // resend limit is enforced here instead, on top of that. See
  // BLOCKERS.md #107.
  sendPhoneOTP: protectedProcedure
    .input(z.object({ phoneNumber: uaePhoneSchema }))
    .mutation(async ({ ctx, input }) => {
      const rateLimit = await checkRateLimit(`phone-otp:send:user:${ctx.userId}`, SEND_LIMIT, SEND_WINDOW_SECONDS);
      if (!rateLimit.allowed) {
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: `Please wait about ${formatRetryAfter(rateLimit.retryAfterSeconds)} before requesting another code.`,
        });
      }

      try {
        await auth.api.sendPhoneNumberOTP({ body: { phoneNumber: input.phoneNumber } });
      } catch (err) {
        if (err instanceof APIError) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: err.body?.message ?? err.message });
        }
        throw err;
      }

      return { method: isWhatsAppConfigured() ? ('whatsapp' as const) : isSmsConfigured() ? ('sms' as const) : ('none' as const) };
    }),

  // `updatePhoneNumber: true` tells the plugin this is an already
  // signed-in user attaching/verifying a phone number on their existing
  // account, not a phone-based sign-up/sign-in — it requires the caller's
  // session (protectedProcedure) and writes straight to that session's
  // user rather than looking up a user by phone number.
  verifyPhoneOTP: protectedProcedure
    .input(z.object({ phoneNumber: uaePhoneSchema, code: z.string().length(6) }))
    .mutation(async ({ ctx, input }) => {
      try {
        await auth.api.verifyPhoneNumber({
          headers: ctx.headers,
          body: { phoneNumber: input.phoneNumber, code: input.code, updatePhoneNumber: true },
        });
      } catch (err) {
        if (err instanceof APIError) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: err.body?.message ?? err.message });
        }
        throw err;
      }
      return { verified: true };
    }),

  // Advanced Professional Registration Form — Step 3's "Email... editable,
  // duplicate check." Better Auth's own `signUp.email` already rejects a
  // duplicate at real submit time (a hard, authoritative check); this is
  // purely a debounced real-time hint while typing, same "nice-to-have
  // UX on top of an already-enforced constraint" posture as
  // checkHandleAvailability (members.ts) already establishes for profile
  // handles. Public — asked before an account exists. Suggested
  // alternatives (task's own "suggestions: string[]") were scope-trimmed:
  // there's no existing "similar email" generator anywhere in this app
  // and inventing one (initials/numbers/etc) is a low-value guess; see
  // BLOCKERS.md.
  checkEmailAvailability: publicProcedure
    .input(z.object({ email: z.string().trim().email() }))
    .query(async ({ ctx, input }) => {
      const [existing] = await ctx.db.select({ id: user.id }).from(user).where(eq(user.email, input.email.toLowerCase())).limit(1);
      return { available: !existing };
    }),

  // Advanced Professional Registration Form — Step 2's "Resume/CV
  // Upload... AI extraction." Protected: by the time the wizard reaches
  // step 2, step 1's own account creation has already produced a real
  // session (and a members row, via updateCompleteProfile) — see
  // register-form.tsx's own step-1 flow. Stores the raw file itself
  // (members.resumeUrl) the same way updateCompleteProfile stores an
  // uploaded photo, independent of whether AI extraction succeeds — an
  // unconfigured/failed parse still leaves the member's resume on file
  // for a human reviewer, same "the upload isn't wasted just because the
  // AI step degraded" posture as every other AI feature's graceful-null
  // contract in this app.
  parseResume: protectedProcedure
    .input(
      z.object({
        filename: z.string().trim().min(1).max(255),
        contentType: z.enum(SUPPORTED_RESUME_MIME_TYPES),
        dataBase64: z.string().min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const rateLimit = await checkRateLimit(`parse-resume:user:${ctx.userId}`, PARSE_RESUME_LIMIT, PARSE_RESUME_WINDOW_SECONDS);
      if (!rateLimit.allowed) {
        throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: `Please wait about ${formatRetryAfter(rateLimit.retryAfterSeconds)} before uploading another resume.` });
      }

      const buffer = Buffer.from(input.dataBase64, 'base64');
      if (buffer.length === 0) throw new TRPCError({ code: 'BAD_REQUEST', message: 'File is empty' });
      if (buffer.length > MAX_RESUME_BYTES) throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'Resume must be 8MB or smaller' });

      let resumeRef: string;
      let detectedMime: string;
      try {
        const saved = await savePrivateFile(buffer, { folder: 'resumes', maxBytes: MAX_RESUME_BYTES, allowed: ['application/pdf', MIME_DOCX, 'image/jpeg', 'image/png'] });
        resumeRef = saved.ref;
        detectedMime = saved.mime;
      } catch (e) {
        if (e instanceof PrivateUploadError) throw new TRPCError({ code: e.status === 413 ? 'PAYLOAD_TOO_LARGE' : 'BAD_REQUEST', message: e.message });
        throw e;
      }

      await ctx.db.update(members).set({ resumeUrl: resumeRef, resumeParsedAt: new Date() }).where(eq(members.userId, ctx.userId));

      const resumeUrl = signedPrivateUrl(resumeRef, ctx.userId) ?? '';
      const result = await parseResumeFile(buffer, detectedMime as (typeof SUPPORTED_RESUME_MIME_TYPES)[number]);
      if (!result) return { resumeUrl, extracted: null, confidence: null };
      return { resumeUrl, extracted: result.extracted, confidence: result.confidence };
    }),
});
