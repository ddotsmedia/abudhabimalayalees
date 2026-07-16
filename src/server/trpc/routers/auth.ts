import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { APIError } from 'better-auth/api';
import { createTRPCRouter, protectedProcedure } from '@/server/trpc/trpc';
import { auth } from '@/lib/auth';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';
import { isWhatsAppConfigured } from '@/lib/whatsapp';
import { isSmsConfigured } from '@/lib/sms';

const uaePhoneSchema = z
  .string()
  .regex(/^\+971[0-9]{9}$/, 'Enter a valid UAE phone number in +971XXXXXXXXX format');

const SEND_LIMIT = 3;
const SEND_WINDOW_SECONDS = 60;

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
});
