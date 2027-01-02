import { stripTags } from '@/lib/strip-tags';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, count, desc, eq } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, protectedProcedure } from '@/server/trpc/trpc';
import { businesses, inquiries, members, products, user } from '@/server/db/schema';
import { INQUIRY_SOURCE_VALUES } from '@/server/db/schema/enums';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';
import { sendEmail } from '@/lib/email';

// Business Directory Phase 11.3 -- a genuinely new dedicated router,
// same "no existing namespace fits" precedent as `search`/`categories`/
// `pages`. Task 2's own "inquiry.submitInquiry"/"inquiry.getInquiries"
// reconciled to `inquiries.X` (plural, the real router namespace), same
// fix every prior phase's own literal "singular.X" brief wording has
// needed.
const PAGE_SIZE = 20;
// Generous enough for a real visitor contacting a few suppliers in one
// session, tight enough to blunt a scripted flood -- same order of
// magnitude as this app's other public-form rate limits (e.g.
// Registration Phase 8.4's own signup/business-register counters).
const SUBMIT_LIMIT = 5;
const SUBMIT_WINDOW_SECONDS = 60 * 60;

// Anonymous, public input embedded directly into an HTML email body
// below -- escaped so a submitter can't inject markup/links into the
// notification the business owner reads in their inbox.
function escapeHtml(input: string): string {
  return input.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export const inquiriesRouter = createTRPCRouter({
  // Task 1's "creates inquiry record" + task 4's "business owner
  // notifications: email on inquiry received (if configured)." Public
  // (no login required) -- task 3's own "required: email + message +
  // phone" implies an anonymous visitor can submit this, unlike Phase
  // 9.2's member-gated `quotes.requestQuote`. `memberId` is resolved
  // server-side from `ctx.userId` when the submitter happens to be
  // signed in, never accepted as a raw client input (a spoofed
  // member_id would misattribute someone else's inquiry).
  submitInquiry: publicProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        productId: z.string().uuid().optional(),
        name: z.string().trim().min(1).max(200),
        email: z.string().trim().email().max(120),
        phone: z.string().trim().min(1).max(40),
        company: z.string().trim().max(200).optional(),
        message: z.string().max(3000).transform(stripTags).pipe(z.string().trim().min(1).max(2000)),
        source: z.enum(INQUIRY_SOURCE_VALUES).default('business_page'),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const rateLimit = await checkRateLimit(`inquiry:submit:ip:${ctx.clientIp}`, SUBMIT_LIMIT, SUBMIT_WINDOW_SECONDS);
      if (!rateLimit.allowed) {
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: `Too many inquiries sent. Try again in ${formatRetryAfter(rateLimit.retryAfterSeconds)}.`,
        });
      }

      const [business] = await ctx.db
        .select({ id: businesses.id, name: businesses.name, ownerId: businesses.ownerId, status: businesses.status })
        .from(businesses)
        .where(eq(businesses.id, input.businessId))
        .limit(1);
      if (!business || business.status !== 'published') throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });

      if (input.productId) {
        const [product] = await ctx.db
          .select({ id: products.id })
          .from(products)
          .where(and(eq(products.id, input.productId), eq(products.businessId, input.businessId)))
          .limit(1);
        if (!product) throw new TRPCError({ code: 'NOT_FOUND', message: 'Product not found' });
      }

      let memberId: string | null = null;
      if (ctx.userId) {
        const [member] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
        memberId = member?.id ?? null;
      }

      const [created] = await ctx.db
        .insert(inquiries)
        .values({
          businessId: input.businessId,
          productId: input.productId ?? null,
          memberId,
          name: input.name,
          email: input.email,
          phone: input.phone,
          company: input.company ?? null,
          message: input.message,
          source: input.source,
        })
        .returning();

      // Task 4's own "if configured" -- `sendEmail` already degrades to
      // a console log when RESEND_API_KEY isn't set (see that lib's own
      // comment), so this call is unconditional; only the *recipient*
      // lookup below is conditional (an admin-curated business with no
      // real owner account has nowhere to send this).
      if (business.ownerId) {
        const [owner] = await ctx.db.select({ email: user.email }).from(user).where(eq(user.id, business.ownerId)).limit(1);
        if (owner?.email) {
          const subject = `New inquiry for ${business.name}`;
          const html = `
            <p>You have a new inquiry on Abudhabi Malayalees for <strong>${escapeHtml(business.name)}</strong>.</p>
            <p><strong>From:</strong> ${escapeHtml(input.name)} (${escapeHtml(input.email)}, ${escapeHtml(input.phone)})</p>
            ${input.company ? `<p><strong>Company:</strong> ${escapeHtml(input.company)}</p>` : ''}
            <p><strong>Message:</strong><br/>${escapeHtml(input.message).replace(/\n/g, '<br/>')}</p>
            <p><a href="https://abudhabimalayalees.com/business-settings/inquiries">View all inquiries in your dashboard</a></p>
          `;
          await sendEmail({ to: owner.email, subject, html });
        }
      }

      return created;
    }),

  // Task 2's "inquiry.getInquiries (business owner, paginated list of
  // inquiries)." A `businessId` input (not "every business the caller
  // owns") since an owner with multiple businesses views one inquiry
  // inbox at a time, same shape as `getServiceBookings`/`getMyProducts`
  // elsewhere in this router family.
  getInquiries: protectedProcedure
    .input(z.object({ businessId: z.string().uuid(), page: z.number().int().min(1).default(1) }))
    .query(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (ctx.session.user.role !== 'admin' && business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN' });

      const where = eq(inquiries.businessId, input.businessId);
      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select()
          .from(inquiries)
          .where(where)
          .orderBy(desc(inquiries.createdAt))
          .limit(PAGE_SIZE)
          .offset((input.page - 1) * PAGE_SIZE),
        ctx.db.select({ total: count() }).from(inquiries).where(where),
      ]);

      const total = totalRows[0]?.total ?? 0;
      return {
        items: rows,
        page: input.page,
        pageSize: PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      };
    }),
});
