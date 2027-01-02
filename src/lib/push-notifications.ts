import webpush from 'web-push';
import { isAllowedPushEndpoint } from '@/lib/push-endpoint';
import { eq, and } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { pushSubscriptions } from '@/server/db/schema';

// PWA & Rich Text Phase 3 — real, self-hosted Web Push. Same
// "inert until configured" contract as every other optional integration
// in this app (isAiConfigured, GOOGLE_PLACES_API_KEY, etc.): unset
// VAPID keys mean `sendPushToMember` silently no-ops rather than
// throwing, so the notification-creation path this hooks into
// (src/lib/notifications.ts's `createNotificationRow`) never breaks a
// deployment that hasn't provisioned real keys.
export function isPushConfigured(): boolean {
  return !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

let vapidConfigured = false;
function ensureVapidConfigured() {
  if (vapidConfigured || !isPushConfigured()) return;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:admin@abudhabimalayalees.com',
    process.env.VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!
  );
  vapidConfigured = true;
}

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
};

// Fan-out to every active subscription for a member (a member can have
// several — one per device/browser that granted push permission). A
// 404/410 response means the browser has permanently invalidated that
// subscription (uninstalled, cleared site data, revoked permission) —
// `web-push`'s own documented signal for "stop sending to this
// endpoint" — so that row is soft-deactivated (not deleted, same
// "keep a real audit trail" posture as every other soft-delete in this
// schema) rather than retried forever. Any other failure (network
// blip, provider hiccup) is logged and swallowed — this is best-effort
// delivery, same posture as `sendNotification`'s own quiet-hours defer,
// and must never surface as an error to the caller that created the
// underlying in-app notification.
export async function sendPushToMember(db: typeof Db, userId: string, payload: PushPayload): Promise<void> {
  if (!isPushConfigured()) return;
  ensureVapidConfigured();

  const subs = await db.select().from(pushSubscriptions).where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.active, true)));
  if (subs.length === 0) return;

  const body = JSON.stringify(payload);

  await Promise.all(
    subs.map(async (sub) => {
      // Defence in depth: never send to a stored endpoint that isn't a known push service (rows saved before the allowlist).
      if (!isAllowedPushEndpoint(sub.endpoint)) {
        await db.update(pushSubscriptions).set({ active: false }).where(eq(pushSubscriptions.id, sub.id));
        return;
      }
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dhKey, auth: sub.authKey } }, body);
        await db.update(pushSubscriptions).set({ lastUsedAt: new Date() }).where(eq(pushSubscriptions.id, sub.id));
      } catch (err) {
        const statusCode = (err as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await db.update(pushSubscriptions).set({ active: false }).where(eq(pushSubscriptions.id, sub.id));
        } else {
          console.error(`[push-notifications] send failed for subscription ${sub.id}:`, err);
        }
      }
    })
  );
}
