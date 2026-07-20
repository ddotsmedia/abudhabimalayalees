import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { desc, eq } from 'drizzle-orm';
import { createTRPCRouter, protectedProcedure } from '@/server/trpc/trpc';
import { db } from '@/server/db';
import { serviceBookings, services, businesses, members, user } from '@/server/db/schema';
import { sendEmail } from '@/lib/email';
import { sendMessage as sendWhatsApp, isWhatsAppConfigured } from '@/lib/whatsapp';
import { cancelBookingReminders } from '@/server/jobs/booking-reminders';
import { buildGoogleCalendarUrl, buildIcsContent } from '@/lib/calendar-links';

// Business Directory Phase 2.3 — the task's own literal `booking.*`
// namespace genuinely doesn't exist anywhere yet (unlike Business
// Directory Phase 1.2/2.2's "singular vs. this app's real plural
// router" reconciliations), so this is a real new router rather than a
// reuse of `businesses`/`members`. Supersedes Business Directory Phase
// 2.2's `businesses.updateBookingStatus` — that mutation could flip a
// booking to `confirmed`/`completed` without ever sending the
// notification task 3 requires, leaving two different ways to reach the
// same state with different side effects. Removed rather than kept
// alongside these three (see BLOCKERS.md).

async function loadFullBooking(bookingId: string) {
  const [row] = await db
    .select({
      booking: serviceBookings,
      serviceName: services.name,
      businessId: businesses.id,
      businessName: businesses.name,
      businessArea: businesses.area,
      businessOwnerId: businesses.ownerId,
      memberId: members.id,
      memberName: members.name,
      memberEmail: user.email,
      memberPhone: members.phone,
    })
    .from(serviceBookings)
    .innerJoin(services, eq(services.id, serviceBookings.serviceId))
    .innerJoin(businesses, eq(businesses.id, services.businessId))
    .innerJoin(members, eq(members.id, serviceBookings.memberId))
    .innerJoin(user, eq(user.id, members.userId))
    .where(eq(serviceBookings.id, bookingId))
    .limit(1);
  return row ?? null;
}

function appointmentWindow(bookingDate: string, startTime: string, endTime: string) {
  return {
    start: new Date(`${bookingDate}T${startTime}+04:00`),
    end: new Date(`${bookingDate}T${endTime}+04:00`),
  };
}

// Task 4's "optional MVP" calendar links, inlined into the notification
// email itself (not just the client-side confirmation screen) so a
// member who only ever checks email still gets them.
function calendarLinksHtml(ctx: NonNullable<Awaited<ReturnType<typeof loadFullBooking>>>) {
  const { start, end } = appointmentWindow(ctx.booking.bookingDate, ctx.booking.startTime, ctx.booking.endTime);
  const event = {
    title: `${ctx.serviceName} at ${ctx.businessName}`,
    description: `Confirmation #${ctx.booking.bookingConfirmationNumber}`,
    location: ctx.businessArea ?? ctx.businessName,
    start,
    end,
  };
  const googleUrl = buildGoogleCalendarUrl(event);
  const icsDataUrl = `data:text/calendar;charset=utf-8,${encodeURIComponent(buildIcsContent(event, ctx.booking.id))}`;
  return `<p><a href="${googleUrl}">Add to Google Calendar</a> &middot; <a href="${icsDataUrl}">Download .ics (Outlook/Apple Calendar)</a></p>`;
}

async function notify(
  ctx: NonNullable<Awaited<ReturnType<typeof loadFullBooking>>>,
  subject: string,
  bodyHtml: string,
  opts: { includeCalendarLinks: boolean }
) {
  const html = opts.includeCalendarLinks ? `${bodyHtml}${calendarLinksHtml(ctx)}` : bodyHtml;
  let delivered = false;
  if (ctx.memberPhone && isWhatsAppConfigured()) {
    const plain = bodyHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    delivered = (await sendWhatsApp(ctx.memberPhone, plain)) !== null;
  }
  if (!delivered) {
    await sendEmail({ to: ctx.memberEmail, subject, html });
  }
}

function assertOwnerOrAdmin(ctx: { session: { user: { role: string } } }, businessOwnerId: string | null, callerId: string) {
  if (ctx.session.user.role !== 'admin' && businessOwnerId !== callerId) throw new TRPCError({ code: 'FORBIDDEN' });
}

export const bookingRouter = createTRPCRouter({
  // Unbriefed but necessary: task 5's own literal
  // "/dashboard/my-bookings" route needs a query returning the caller's
  // own bookings across every business — nothing built in Business
  // Directory Phase 2.2 already does this (that phase only ever built
  // the business-facing `getServiceBookings`).
  getMyBookings: protectedProcedure.query(async ({ ctx }) => {
    const [me] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
    if (!me) return [];

    return ctx.db
      .select({
        id: serviceBookings.id,
        serviceId: serviceBookings.serviceId,
        serviceName: services.name,
        businessId: businesses.id,
        businessName: businesses.name,
        bookingDate: serviceBookings.bookingDate,
        startTime: serviceBookings.startTime,
        endTime: serviceBookings.endTime,
        status: serviceBookings.status,
        bookingConfirmationNumber: serviceBookings.bookingConfirmationNumber,
        customerNotes: serviceBookings.customerNotes,
        createdAt: serviceBookings.createdAt,
      })
      .from(serviceBookings)
      .innerJoin(services, eq(services.id, serviceBookings.serviceId))
      .innerJoin(businesses, eq(businesses.id, services.businessId))
      .where(eq(serviceBookings.memberId, me.id))
      .orderBy(desc(serviceBookings.bookingDate), desc(serviceBookings.startTime));
  }),

  // Task 2 — "business confirms pending booking, sends SMS/email
  // confirmation." Business-only (owner or admin); only a genuinely
  // `pending` booking can be confirmed.
  confirmBooking: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const full = await loadFullBooking(input.id);
      if (!full) throw new TRPCError({ code: 'NOT_FOUND', message: 'Booking not found' });
      assertOwnerOrAdmin(ctx, full.businessOwnerId, ctx.userId);
      if (full.booking.status !== 'pending') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Only a pending booking can be confirmed' });
      }

      const [updated] = await ctx.db.update(serviceBookings).set({ status: 'confirmed' }).where(eq(serviceBookings.id, input.id)).returning();

      await notify(
        full,
        `Booking confirmed — ${full.serviceName}`,
        `<p>Hi ${full.memberName}, your booking for <strong>${full.serviceName}</strong> at ${full.businessName} on ${full.booking.bookingDate} at ${full.booking.startTime.slice(0, 5)} is now confirmed. Confirmation #${full.booking.bookingConfirmationNumber}.</p>`,
        { includeCalendarLinks: true }
      );

      return updated;
    }),

  // Task 2 — "mark as completed, trigger review prompt." Business-only.
  completeBooking: protectedProcedure
    .input(z.object({ id: z.string().uuid(), appointmentNotes: z.string().trim().max(2000).optional() }))
    .mutation(async ({ ctx, input }) => {
      const full = await loadFullBooking(input.id);
      if (!full) throw new TRPCError({ code: 'NOT_FOUND', message: 'Booking not found' });
      assertOwnerOrAdmin(ctx, full.businessOwnerId, ctx.userId);
      if (full.booking.status !== 'confirmed') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Only a confirmed booking can be marked completed' });
      }

      const [updated] = await ctx.db
        .update(serviceBookings)
        .set({ status: 'completed', appointmentNotes: input.appointmentNotes ?? full.booking.appointmentNotes })
        .where(eq(serviceBookings.id, input.id))
        .returning();

      // "Trigger review prompt" — this app's own review system
      // (Business Directory Phase 1.2) has no in-app notification
      // channel, so the prompt is a real email linking straight to the
      // business's page, where the review form already lives.
      await sendEmail({
        to: full.memberEmail,
        subject: `How was your ${full.serviceName} appointment?`,
        html: `<p>Hi ${full.memberName}, your appointment at ${full.businessName} is complete. <a href="${process.env.NEXT_PUBLIC_APP_URL ?? 'https://abudhabimalayalees.com'}/business-directory/${full.businessId}">Leave a review &rarr;</a></p>`,
      });

      return updated;
    }),

  // Task 2 — "cancelBooking (either party, with reason)." The one
  // mutation in this router callable by the member themself, not just
  // the business.
  cancelBooking: protectedProcedure
    .input(z.object({ id: z.string().uuid(), reason: z.string().trim().max(1000).optional() }))
    .mutation(async ({ ctx, input }) => {
      const full = await loadFullBooking(input.id);
      if (!full) throw new TRPCError({ code: 'NOT_FOUND', message: 'Booking not found' });

      const isOwnerOrAdmin = ctx.session.user.role === 'admin' || full.businessOwnerId === ctx.userId;
      const [me] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      const isBookingMember = !!me && me.id === full.memberId;
      if (!isOwnerOrAdmin && !isBookingMember) throw new TRPCError({ code: 'FORBIDDEN' });

      if (full.booking.status === 'cancelled' || full.booking.status === 'completed') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'This booking can no longer be cancelled' });
      }

      // A reason is stored in whichever notes field matches who's
      // cancelling — task 1 named two general note fields, not a
      // dedicated cancellation-reason column.
      const notesPatch = input.reason
        ? isBookingMember
          ? { customerNotes: input.reason }
          : { appointmentNotes: input.reason }
        : {};

      const [updated] = await ctx.db
        .update(serviceBookings)
        .set({ status: 'cancelled', ...notesPatch })
        .where(eq(serviceBookings.id, input.id))
        .returning();

      await cancelBookingReminders(input.id);

      await notify(
        full,
        `Booking cancelled — ${full.serviceName}`,
        `<p>Hi ${full.memberName}, your booking for <strong>${full.serviceName}</strong> at ${full.businessName} on ${full.booking.bookingDate} at ${full.booking.startTime.slice(0, 5)} has been cancelled${input.reason ? `: ${input.reason}` : '.'}</p>`,
        { includeCalendarLinks: false }
      );

      return updated;
    }),
});
