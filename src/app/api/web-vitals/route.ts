type WebVitalMetric = {
  name: string;
  value: number;
  id: string;
  rating?: string;
};

// Optimization Phase 5 — sendBeacon delivers a same-origin POST with no
// way to read a response, so this only ever needs to log and return an
// empty 204; there's nothing for the client to do with a reply.
export async function POST(req: Request) {
  const metric = (await req.json().catch(() => null)) as WebVitalMetric | null;
  if (metric && typeof metric.value === 'number') {
    console.log(`[web-vitals] ${metric.name}=${metric.value.toFixed(2)} rating=${metric.rating ?? 'n/a'} id=${metric.id}`);
  }
  return new Response(null, { status: 204 });
}
