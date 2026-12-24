import { checkRateLimit } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/get-client-ip';
import { db } from '@/server/db';
import { pwaInstallEvents, pwaOfflineSessions } from '@/server/db/schema';
import { auth } from '@/lib/auth';

// PWA & Rich Text Phase 3 — same `sendBeacon` telemetry pattern as
// Optimization Phase 5's `/api/web-vitals` (that route's own comment
// applies verbatim here): same-origin POST with no readable response,
// best-effort persistence only, a write failure is caught/swallowed
// rather than surfaced. Two real client-fired event kinds share this
// one route rather than two separate ones, since both are small,
// low-frequency, fire-and-forget beacons with the same shape:
// - 'install': real `beforeinstallprompt`/`appinstalled` events
//   (see `pwa-install-tracker.tsx`), persisted to `pwa_install_events`.
// - 'offline': a real offline->online (or offline->unload) round trip
//   (see `offline-queue.ts`), persisted to `pwa_offline_sessions`.
// No fabricated sample data anywhere downstream — the admin pages read
// these two tables directly and show an honest "no data yet" state
// when they're empty, which is expected at this app's real traffic
// scale per every prior phase's own verification.
const MAX_PATH_LENGTH = 500;

type InstallBeacon = {
  kind: 'install';
  eventType: string;
  outcome?: string;
  path?: string;
};

type OfflineBeacon = {
  kind: 'offline';
  path?: string;
  offlineDurationMs?: number;
  hadQueuedSubmission?: boolean;
};

type Beacon = InstallBeacon | OfflineBeacon;

export async function POST(req: Request) {
  // Anyone can post here, so one visitor cannot fill the database.
  if (!(await checkRateLimit(`beacon:pwa:${getClientIp(req.headers)}`, 120, 60 * 60).catch(() => ({ allowed: false }))).allowed) return new Response(null, { status: 204 });
  const body = (await req.json().catch(() => null)) as Beacon | null;
  if (!body || (body.kind !== 'install' && body.kind !== 'offline')) {
    return new Response(null, { status: 204 });
  }

  // Best-effort — a signed-out visitor (e.g. installing the PWA before
  // ever logging in) still gets logged, just with a null userId, same
  // "anonymous is fine for this table" posture as web_vitals_log.
  const session = await auth.api.getSession({ headers: req.headers }).catch(() => null);
  const userId = session?.user?.id ?? null;

  try {
    if (body.kind === 'install') {
      if (!body.eventType) return new Response(null, { status: 204 });
      await db.insert(pwaInstallEvents).values({
        eventType: body.eventType.slice(0, 30),
        outcome: body.outcome?.slice(0, 20) ?? null,
        userId,
        path: body.path?.slice(0, MAX_PATH_LENGTH) ?? null,
      });
    } else {
      await db.insert(pwaOfflineSessions).values({
        userId,
        path: body.path?.slice(0, MAX_PATH_LENGTH) ?? null,
        offlineDurationMs: typeof body.offlineDurationMs === 'number' ? Math.round(body.offlineDurationMs) : null,
        hadQueuedSubmission: !!body.hadQueuedSubmission,
      });
    }
  } catch (err) {
    console.error('[pwa-events] failed to persist event:', err);
  }

  return new Response(null, { status: 204 });
}
