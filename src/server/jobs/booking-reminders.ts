import { eq } from 'drizzle-orm';
import { db } from '@/server/db';
import { serviceBookings, services, businesses, members, user } from '@/server/db/schema';
import { bookingRemindersQueue } from '@/server/jobs/queue';
import { sendEmail } from '@/lib/email';
import { sendMessage as sendWhatsApp, isWhatsAppConfigured } from '@/lib/whatsapp';

const ONE_HOUR_MS = 60 * 60 * 1000;
const REMINDER_24H_MS = 24 * ONE_HOUR_MS;

// Business Directory Phase 2.3 — `bookingDate`/`startTime` are plain,
// timezone-free strings (Phase 2.2's own deliberate choice). This app's
// whole community/business base is UAE-only (UTC+4, no DST), so a real
// appointment instant is reconstructed with that fixed offset rather
// than trusting whatever timezone the Node process itself happens to
// run in.
function appointmentInstant(bookingDate: string, startTime: string): Date {
  return new Date(`${bookingDate}T${startTime}+04:00`);
}

// Called once, right after `members.bookService` creates a row. Skips
// scheduling a milestone that's already in the past (a booking made
// less than 24h out never gets a 24h reminder — there's nothing wrong
// with that, it's just too late for that specific milestone).
export async function scheduleBookingReminders(bookingId: string, bookingDate: string, startTime: string): Promise<void> {
  const appointmentAt = appointmentInstant(bookingDate, startTime).getTime();
  const now = Date.now();

  const delay24h = appointmentAt - REMINDER_24H_MS - now;
  if (delay24h > 0) {
    await bookingRemindersQueue.add('reminder_24h', { bookingId }, { jobId: `reminder-24h-${bookingId}`, delay: delay24h });
  }

  const delay1h = appointmentAt - ONE_HOUR_MS - now;
  if (delay1h > 0) {
    await bookingRemindersQueue.add('reminder_1h', { bookingId }, { jobId: `reminder-1h-${bookingId}`, delay: delay1h });
  }
}

// Called from `booking.cancelBooking` — a cancelled appointment
// shouldn't still get a "your appointment is tomorrow" reminder. Safe
// to call even if a job already fired or was never scheduled;
// `Queue.remove` on an unknown id is a no-op.
export async function cancelBookingReminders(bookingId: string): Promise<void> {
  await bookingRemindersQueue.remove(`reminder-24h-${bookingId}`);
  await bookingRemindersQueue.remove(`reminder-1h-${bookingId}`);
}

async function loadReminderContext(bookingId: string) {
  const [row] = await db
    .select({
      booking: serviceBookings,
      serviceName: services.name,
      businessName: businesses.name,
      businessArea: businesses.area,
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

// The actual job handler — real WhatsApp-preferred, email-fallback send
// (same "WhatsApp if configured/on file, else email" precedent as this
// app's other notification paths), guarded by its own `reminder*Sent`
// flag so a retried/duplicate job can never double-send.
export async function sendBookingReminder(bookingId: string, which: '24h' | '1h'): Promise<{ sent: boolean }> {
  const ctx = await loadReminderContext(bookingId);
  if (!ctx) return { sent: false };
  const { booking } = ctx;

  if (booking.status === 'cancelled') return { sent: false };
  const alreadySent = which === '24h' ? booking.reminder24hSent : booking.reminder1hSent;
  if (alreadySent) return { sent: false };

  const when = which === '24h' ? 'tomorrow' : 'in 1 hour';
  const text = `Reminder: your "${ctx.serviceName}" appointment at ${ctx.businessName} is ${when} (${booking.bookingDate} at ${booking.startTime.slice(0, 5)}). Confirmation #${booking.bookingConfirmationNumber}.`;

  let delivered = false;
  if (ctx.memberPhone && isWhatsAppConfigured()) {
    const result = await sendWhatsApp(ctx.memberPhone, text);
    delivered = result !== null;
  }
  if (!delivered) {
    await sendEmail({ to: ctx.memberEmail, subject: `Reminder: ${ctx.serviceName} ${when}`, html: `<p>${text}</p>` });
    delivered = true;
  }

  await db
    .update(serviceBookings)
    .set(which === '24h' ? { reminder24hSent: true } : { reminder1hSent: true })
    .where(eq(serviceBookings.id, bookingId));

  return { sent: delivered };
}
