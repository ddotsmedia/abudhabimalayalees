import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { count, desc, eq, ilike, inArray, isNull } from 'drizzle-orm';
import { createTRPCRouter, adminProcedure } from '@/server/trpc/trpc';
import { newsletterSubscribers, newsletterCampaigns } from '@/server/db/schema';
import { sendEmail } from '@/lib/email';
import { appUrl } from '@/lib/email-footer';
import { signUnsubscribeToken } from '@/lib/unsubscribe-token';

const PAGE_SIZE = 25;
const MAX_IMPORT_ROWS = 2000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SEND_CHUNK_SIZE = 10;

function unsubscribeFooter(subscriberId: string): string {
  const token = signUnsubscribeToken(subscriberId);
  const url = `${appUrl()}/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`;
  return `<p style="color:#888888;font-size:12px;margin-top:24px">Don't want these emails? <a href="${url}">Unsubscribe</a>.</p>`;
}

// Open tracking is a best-effort aggregate counter (see newsletter.ts's
// own schema comment) — a 1x1 pixel hit increments
// `newsletter_campaigns.open_count`, it does not attribute opens to a
// specific subscriber.
function trackingPixel(campaignId: string): string {
  return `<img src="${appUrl()}/api/newsletter/track/${campaignId}" width="1" height="1" alt="" style="display:none" />`;
}

// Admin Panel Upgrade — real newsletter/broadcast campaign management,
// distinct from `emailCampaigns` (the existing router that manually
// triggers the automated per-user lifecycle emails). "Scheduled
// emails" (send-later / recurring campaigns) is explicitly out of
// scope here — this app has BullMQ wired for delayed per-user jobs
// (Registration Phase 8.5) but no admin-facing job scheduler UI, and
// building one is materially more scope than this task's "genuinely
// missing pieces" framing covers; campaigns here send immediately.
export const adminNewsletterRouter = createTRPCRouter({
  listSubscribers: adminProcedure
    .input(z.object({ page: z.number().int().min(1).default(1), search: z.string().trim().optional() }))
    .query(async ({ ctx, input }) => {
      const where = input.search ? ilike(newsletterSubscribers.email, `%${input.search}%`) : undefined;
      const [[{ total }], rows] = await Promise.all([
        ctx.db.select({ total: count() }).from(newsletterSubscribers).where(where),
        ctx.db
          .select()
          .from(newsletterSubscribers)
          .where(where)
          .orderBy(desc(newsletterSubscribers.subscribedAt))
          .limit(PAGE_SIZE)
          .offset((input.page - 1) * PAGE_SIZE),
      ]);
      return { subscribers: rows, total, page: input.page, pageSize: PAGE_SIZE };
    }),

  // Unpaginated, for client-side CSV export — bounded by this app's
  // real subscriber count (a community mailing list, not a bulk
  // marketing platform), same "just return everything" posture as
  // other small admin export surfaces in this app.
  listAllSubscribersForExport: adminProcedure.query(async ({ ctx }) => {
    return ctx.db.select().from(newsletterSubscribers).orderBy(desc(newsletterSubscribers.subscribedAt));
  }),

  addSubscriber: adminProcedure
    .input(z.object({ email: z.string().trim().toLowerCase().email(), name: z.string().trim().max(200).optional() }))
    .mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db.select({ id: newsletterSubscribers.id }).from(newsletterSubscribers).where(eq(newsletterSubscribers.email, input.email)).limit(1);
      if (existing) throw new TRPCError({ code: 'CONFLICT', message: 'That email is already subscribed.' });

      const [row] = await ctx.db.insert(newsletterSubscribers).values({ email: input.email, name: input.name }).returning();
      return row;
    }),

  removeSubscriber: adminProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    await ctx.db.delete(newsletterSubscribers).where(eq(newsletterSubscribers.id, input.id));
    return { success: true };
  }),

  // Same "client parses CSV, server validates rows" split as
  // admin.bulkImportMembers/bulkImportBusinesses (Registration Phase
  // 7.3) — reused deliberately rather than re-inventing a second CSV
  // pipeline shape.
  importSubscribers: adminProcedure
    .input(z.object({ rows: z.array(z.record(z.string(), z.string())).min(1).max(MAX_IMPORT_ROWS) }))
    .mutation(async ({ ctx, input }) => {
      const candidateEmails = input.rows.map((r) => r.email?.trim().toLowerCase()).filter((e): e is string => !!e && EMAIL_REGEX.test(e));
      const existingRows = candidateEmails.length
        ? await ctx.db.select({ email: newsletterSubscribers.email }).from(newsletterSubscribers).where(inArray(newsletterSubscribers.email, candidateEmails))
        : [];
      const existingEmails = new Set(existingRows.map((r) => r.email.toLowerCase()));

      const seenInFile = new Set<string>();
      const toInsert: { email: string; name?: string; source: string }[] = [];
      let failed = 0;
      let duplicates = 0;

      for (const raw of input.rows) {
        const email = raw.email?.trim().toLowerCase();
        if (!email || !EMAIL_REGEX.test(email)) {
          failed++;
          continue;
        }
        if (existingEmails.has(email) || seenInFile.has(email)) {
          duplicates++;
          continue;
        }
        seenInFile.add(email);
        toInsert.push({ email, name: raw.name?.trim() || undefined, source: 'csv_import' });
      }

      if (toInsert.length > 0) {
        await ctx.db.insert(newsletterSubscribers).values(toInsert);
      }

      return { created: toInsert.length, duplicates, failed };
    }),

  listCampaigns: adminProcedure.query(async ({ ctx }) => {
    return ctx.db.select().from(newsletterCampaigns).orderBy(desc(newsletterCampaigns.createdAt));
  }),

  getCampaign: adminProcedure.input(z.object({ id: z.string().uuid() })).query(async ({ ctx, input }) => {
    const [row] = await ctx.db.select().from(newsletterCampaigns).where(eq(newsletterCampaigns.id, input.id)).limit(1);
    if (!row) throw new TRPCError({ code: 'NOT_FOUND' });
    return row;
  }),

  createCampaign: adminProcedure
    .input(z.object({ name: z.string().trim().min(1).max(200), subject: z.string().trim().min(1).max(200), bodyHtml: z.string().trim().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const [row] = await ctx.db.insert(newsletterCampaigns).values(input).returning();
      return row;
    }),

  updateCampaign: adminProcedure
    .input(z.object({ id: z.string().uuid(), name: z.string().trim().min(1).max(200), subject: z.string().trim().min(1).max(200), bodyHtml: z.string().trim().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db.select({ status: newsletterCampaigns.status }).from(newsletterCampaigns).where(eq(newsletterCampaigns.id, input.id)).limit(1);
      if (!existing) throw new TRPCError({ code: 'NOT_FOUND' });
      if (existing.status !== 'draft') throw new TRPCError({ code: 'BAD_REQUEST', message: 'Only draft campaigns can be edited.' });

      const [row] = await ctx.db
        .update(newsletterCampaigns)
        .set({ name: input.name, subject: input.subject, bodyHtml: input.bodyHtml })
        .where(eq(newsletterCampaigns.id, input.id))
        .returning();
      return row;
    }),

  deleteCampaign: adminProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const [existing] = await ctx.db.select({ status: newsletterCampaigns.status }).from(newsletterCampaigns).where(eq(newsletterCampaigns.id, input.id)).limit(1);
    if (!existing) throw new TRPCError({ code: 'NOT_FOUND' });
    if (existing.status !== 'draft') throw new TRPCError({ code: 'BAD_REQUEST', message: 'Only draft campaigns can be deleted.' });

    await ctx.db.delete(newsletterCampaigns).where(eq(newsletterCampaigns.id, input.id));
    return { success: true };
  }),

  // Sends immediately, synchronously, chunked at SEND_CHUNK_SIZE
  // concurrent sends — same "just await the whole sweep inline" posture
  // as admin.runComplianceAudit, reasonable at this app's real
  // subscriber-list scale. One subscriber's send failure (e.g. Resend
  // rejects an address) doesn't abort the rest of the batch.
  sendCampaign: adminProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const [campaign] = await ctx.db.select().from(newsletterCampaigns).where(eq(newsletterCampaigns.id, input.id)).limit(1);
    if (!campaign) throw new TRPCError({ code: 'NOT_FOUND' });
    if (campaign.status !== 'draft') throw new TRPCError({ code: 'BAD_REQUEST', message: 'This campaign was already sent.' });

    await ctx.db.update(newsletterCampaigns).set({ status: 'sending' }).where(eq(newsletterCampaigns.id, input.id));

    const recipients = await ctx.db
      .select({ id: newsletterSubscribers.id, email: newsletterSubscribers.email })
      .from(newsletterSubscribers)
      .where(isNull(newsletterSubscribers.unsubscribedAt));

    let sent = 0;
    for (let i = 0; i < recipients.length; i += SEND_CHUNK_SIZE) {
      const chunk = recipients.slice(i, i + SEND_CHUNK_SIZE);
      const outcomes = await Promise.allSettled(
        chunk.map((r) =>
          sendEmail({
            to: r.email,
            subject: campaign.subject,
            html: `${campaign.bodyHtml}${trackingPixel(campaign.id)}${unsubscribeFooter(r.id)}`,
          })
        )
      );
      sent += outcomes.filter((o) => o.status === 'fulfilled').length;
    }

    const [row] = await ctx.db
      .update(newsletterCampaigns)
      .set({ status: 'sent', sentAt: new Date(), recipientCount: sent })
      .where(eq(newsletterCampaigns.id, input.id))
      .returning();
    return row;
  }),
});
