import { z } from 'zod';
import { createTRPCRouter, adminProcedure } from '@/server/trpc/trpc';
import { sendWelcomeEmail, sendIncompleteProfileReminder } from '@/server/jobs/email-campaigns';

// Registration Phase 8.5 task 2's own literal procedure names. Admin-only
// — the automatic path is the BullMQ worker, triggered from
// src/lib/auth.ts's signup hook, not this router. This exists for the
// task's own "or manually trigger job for testing" verification
// instruction, and doubles as a real ops tool afterward (e.g. resending
// a welcome email on a support request) rather than being test-only
// scaffolding. See BLOCKERS.md.
export const emailCampaignsRouter = createTRPCRouter({
  sendWelcomeEmail: adminProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ input }) => sendWelcomeEmail(input.userId)),

  sendIncompleteProfileReminder: adminProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ input }) => sendIncompleteProfileReminder(input.userId)),
});
