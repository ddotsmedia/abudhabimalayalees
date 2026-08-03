import { eq } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { notificationPreferences, notifications, members } from '@/server/db/schema';
import type { NOTIFICATION_TYPE_VALUES } from '@/server/db/schema/enums';
import { notificationDeliveryQueue } from '@/server/jobs/queue';
import { sendPushToMember, isPushConfigured } from '@/lib/push-notifications';

export type NotificationType = (typeof NOTIFICATION_TYPE_VALUES)[number];

// Task's own literal per-type preference field names.
const PREFERENCE_FIELD: Record<NotificationType, keyof typeof notificationPreferences.$inferSelect> = {
  endorsement: 'endorsement',
  profile_view: 'profileView',
  recommendation: 'recommendation',
  message: 'message',
  job_match: 'jobMatch',
  event: 'event',
  achievement: 'achievement',
  // Animations & Real-time Phase 1 — the new 'review' type (see
  // enums.ts). Same on/off-by-preference gating as every other type.
  review: 'review',
};

async function getOrCreatePreferences(db: typeof Db, memberId: string) {
  const [existing] = await db.select().from(notificationPreferences).where(eq(notificationPreferences.memberId, memberId)).limit(1);
  if (existing) return existing;
  const [created] = await db.insert(notificationPreferences).values({ memberId }).onConflictDoNothing({ target: notificationPreferences.memberId }).returning();
  return created ?? (await db.select().from(notificationPreferences).where(eq(notificationPreferences.memberId, memberId)).limit(1))[0];
}

// Converts a Postgres `time` string ("22:00:00") to minutes-since-
// midnight for simple wraparound-safe comparison.
function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

// Real IANA-timezone-aware "what time is it right now for this member,"
// not a naive UTC comparison — task's own preference row carries a real
// per-member timezone specifically so this works correctly regardless
// of server TZ (see BLOCKERS.md's own write-up on this VPS's Postgres
// session timezone causing real, separate recency-scoring bugs
// elsewhere — this function deliberately avoids that class of mistake
// by using `Intl.DateTimeFormat`, not a raw DB timestamp diff).
function currentMinutesInTimezone(now: Date, timezone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: timezone, hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(now);
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  return hour * 60 + minute;
}

// Returns true if `nowMinutes` falls inside [start, end), handling the
// overnight-wraparound case (e.g. 22:00-08:00) the same way a plain
// `start <= now && now < end` never could.
function isWithinQuietHours(nowMinutes: number, startMinutes: number, endMinutes: number): boolean {
  if (startMinutes === endMinutes) return false;
  if (startMinutes < endMinutes) return nowMinutes >= startMinutes && nowMinutes < endMinutes;
  return nowMinutes >= startMinutes || nowMinutes < endMinutes;
}

// Next occurrence of `endMinutes` (member-local) as a real UTC Date,
// for scheduling the delayed "send at end of quiet period" job.
function nextOccurrenceOfLocalTime(now: Date, timezone: string, endMinutes: number, nowMinutesLocal: number): Date {
  const minutesUntilEnd = endMinutes > nowMinutesLocal ? endMinutes - nowMinutesLocal : 24 * 60 - nowMinutesLocal + endMinutes;
  return new Date(now.getTime() + minutesUntilEnd * 60 * 1000);
}

export type SendNotificationInput = {
  memberId: string;
  type: NotificationType;
  actorId?: string | null;
  actorName?: string | null;
  title: string;
  content?: string | null;
  link?: string | null;
};

async function createNotificationRow(db: typeof Db, input: SendNotificationInput) {
  await db.insert(notifications).values({
    memberId: input.memberId,
    type: input.type,
    actorId: input.actorId ?? null,
    actorName: input.actorName ?? null,
    title: input.title,
    content: input.content ?? null,
    link: input.link ?? null,
  });

  // PWA & Rich Text Phase 3 — real Web Push fan-out, wired into this
  // one real choke point (both `sendNotification` and
  // `deliverQueuedNotification` funnel through here) rather than a
  // second, disconnected push-sending system. `isPushConfigured()` is
  // checked first specifically to skip the extra `members` lookup
  // entirely on a deployment with no VAPID keys provisioned (every
  // deployment so far, per BLOCKERS.md) — not just deferring to
  // `sendPushToMember`'s own internal no-op, to avoid a wasted query on
  // every single notification this app ever creates.
  if (isPushConfigured()) {
    const [memberRow] = await db.select({ userId: members.userId }).from(members).where(eq(members.id, input.memberId)).limit(1);
    if (memberRow?.userId) {
      await sendPushToMember(db, memberRow.userId, {
        title: input.title,
        body: input.content ?? '',
        url: input.link ?? '/notifications',
      });
    }
  }
}

// Task's own `notification.sendNotification` — checks the per-type
// preference (skip entirely if off), then quiet hours (defer to a
// precise BullMQ delayed job rather than creating the row now). Not a
// tRPC procedure itself (no brief anywhere calls this from the client —
// every real caller is server-side: endorseSkill, achievement triggers,
// etc.), same "shared lib function, not a public mutation" posture as
// recomputeTrustScore.
export async function sendNotification(db: typeof Db, input: SendNotificationInput): Promise<void> {
  const prefs = await getOrCreatePreferences(db, input.memberId);
  if (prefs && !prefs[PREFERENCE_FIELD[input.type]]) return;

  const now = new Date();
  if (prefs?.quietHoursStart && prefs?.quietHoursEnd) {
    const startMinutes = timeToMinutes(prefs.quietHoursStart);
    const endMinutes = timeToMinutes(prefs.quietHoursEnd);
    const nowMinutesLocal = currentMinutesInTimezone(now, prefs.timezone);

    if (isWithinQuietHours(nowMinutesLocal, startMinutes, endMinutes)) {
      const sendAt = nextOccurrenceOfLocalTime(now, prefs.timezone, endMinutes, nowMinutesLocal);
      await notificationDeliveryQueue.add('deliver_notification', input, { delay: Math.max(0, sendAt.getTime() - now.getTime()) });
      return;
    }
  }

  await createNotificationRow(db, input);
}

// The notification-delivery worker's own job handler — creates the row
// for real once a quiet-hours-deferred job's delay elapses.
export async function deliverQueuedNotification(db: typeof Db, input: SendNotificationInput): Promise<void> {
  await createNotificationRow(db, input);
}
