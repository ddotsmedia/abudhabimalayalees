import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { createTRPCRouter, protectedProcedure, publicProcedure } from '@/server/trpc/trpc';
import { uploadBuffer } from '@/lib/storage';
import { suggestContinuation, checkGrammar, adjustTone } from '@/lib/ai/rich-text-assist';
import { checkRateLimit } from '@/lib/rate-limit';
import { enforceAiRateLimit } from '@/lib/ai-rate-limit';

// PWA & Rich Text Phase 3 — the new shared `RichTextEditor`'s image
// insertion needs one upload endpoint usable from all 4 integration
// points (business description, review, job description, bio) — none
// of them are scoped to a business the way `businesses.uploadContentImage`
// is (a review/job/bio isn't "a business's content"), so this is a new,
// deliberately generic endpoint rather than reusing that business-scoped
// one. Same base64-in/URL-out shape and 2MB cap as
// `businessImageInputSchema`/`uploadBusinessContentImage` (businesses.ts)
// -- `uploadBuffer` (src/lib/storage.ts) already runs every image
// through `compressImage` (Optimization Phase 2) internally, so no
// separate compression step is needed here.
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

export const richTextRouter = createTRPCRouter({
  uploadImage: protectedProcedure
    .input(
      z.object({
        filename: z.string().trim().min(1).max(255),
        contentType: z.enum(['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
        dataBase64: z.string().min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const limit = await checkRateLimit(`rich-text:image:user:${ctx.userId}`, 60, 24 * 60 * 60);
      if (!limit.allowed) throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: 'Too many images for today. Please try again tomorrow.' });
      const buffer = Buffer.from(input.dataBase64, 'base64');
      if (buffer.length === 0) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Image is empty' });
      if (buffer.length > MAX_IMAGE_BYTES) {
        throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'Image must be 2MB or smaller' });
      }
      const ext = MIME_TO_EXT[input.contentType];
      const url = await uploadBuffer(buffer, `rich-text/${randomUUID()}.${ext}`, input.contentType);
      return { url };
    }),

  // AI plumbing for the editor's own "AI" toolbar affordance — public,
  // same posture as businesses.generateBusinessDescription (business
  // description editing can happen pre-auth, mid-registration); no
  // per-caller sensitivity to gate here beyond what `isAiConfigured()`
  // itself already gates. Each degrades to `{ text: null }` when
  // ANTHROPIC_API_KEY is unset, exactly like every other AI feature in
  // this app — that's expected on this deployment, not a gap.
  assistContinue: publicProcedure
    .input(z.object({ text: z.string().trim().max(4000) }))
    .mutation(async ({ ctx, input }) => {
      await enforceAiRateLimit('rich-text', ctx.clientIp ?? 'unknown');
      return { text: await suggestContinuation(input.text) };
    }),

  assistGrammar: publicProcedure
    .input(z.object({ text: z.string().trim().min(1).max(4000) }))
    .mutation(async ({ ctx, input }) => {
      await enforceAiRateLimit('rich-text', ctx.clientIp ?? 'unknown');
      return { text: await checkGrammar(input.text) };
    }),

  assistTone: publicProcedure
    .input(z.object({ text: z.string().trim().min(1).max(4000), tone: z.enum(['professional', 'friendly', 'concise']) }))
    .mutation(async ({ ctx, input }) => {
      await enforceAiRateLimit('rich-text', ctx.clientIp ?? 'unknown');
      return { text: await adjustTone(input.text, input.tone) };
    }),
});
