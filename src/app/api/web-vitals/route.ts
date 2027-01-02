import { checkRateLimit } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/get-client-ip';
import { db } from '@/server/db';
import { webVitalsLog } from '@/server/db/schema';

type WebVitalMetric = {
  name: string;
  value: number;
  id: string;
  rating?: string;
  path?: string;
};

const MAX_PATH_LENGTH = 500;

// Optimization Phase 5 — sendBeacon delivers a same-origin POST with no
// way to read a response, so this only ever needs to log/persist and
// return an empty 204; there's nothing for the client to do with a reply.
//
// SEO Phase 6.1 task 1 — now also persists to `web_vitals_log` (see that
// table's own schema comment) so `/admin/seo-audit` (task 5) can show
// real aggregated Core Web Vitals instead of only ever appearing in a
// live `pm2 logs` tail. The `console.log` stays too — cheap, and still
// useful for a developer watching logs in real time. A write failure
// here (e.g. a bad payload) is caught and swallowed, not thrown — this
// is a best-effort telemetry beacon, and a broken metric write must
// never surface as a real error to the reporting client (which can't
// read the response anyway).
export async function POST(req: Request) {
  // Anyone can post here, so one visitor cannot fill the database.
  if (!(await checkRateLimit(`beacon:vitals:${getClientIp(req.headers)}`, 120, 60 * 60).catch(() => ({ allowed: false }))).allowed) return new Response(null, { status: 204 });
  const metric = (await req.json().catch(() => null)) as WebVitalMetric | null;
  if (!metric || typeof metric.value !== 'number' || typeof metric.name !== 'string' || !metric.name) {
    return new Response(null, { status: 204 });
  }


  try {
    await db.insert(webVitalsLog).values({
      name: metric.name.slice(0, 20),
      value: metric.value,
      rating: metric.rating?.slice(0, 20) ?? null,
      path: metric.path?.slice(0, MAX_PATH_LENGTH) ?? null,
    });
  } catch (err) {
    console.error('[web-vitals] failed to persist metric:', err);
  }

  return new Response(null, { status: 204 });
}
