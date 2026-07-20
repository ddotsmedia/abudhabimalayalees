import { Worker } from 'bullmq';
import { BOOKING_REMINDERS_QUEUE, parseConnectionOptions } from '@/server/jobs/queue';
import { sendBookingReminder } from '@/server/jobs/booking-reminders';

let started = false;

export function startBookingRemindersWorker(): void {
  if (started) return;
  started = true;

  const worker = new Worker(
    BOOKING_REMINDERS_QUEUE,
    async (job) => {
      const { bookingId } = job.data as { bookingId: string };
      if (job.name === 'reminder_24h') return sendBookingReminder(bookingId, '24h');
      if (job.name === 'reminder_1h') return sendBookingReminder(bookingId, '1h');
      throw new Error(`Unknown booking reminder job: ${job.name}`);
    },
    { connection: parseConnectionOptions() }
  );

  worker.on('failed', (job, err) => {
    console.error(`[booking-reminders] job ${job?.id} (${job?.name}) failed:`, err);
  });

  console.log('[booking-reminders] worker started');
}
