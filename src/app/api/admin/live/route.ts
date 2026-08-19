import { headers } from 'next/headers';
import { auth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// Live Analytics (SSE) — genuinely live push updates for the admin
// dashboard's charts, which today fetch once on mount and never
// refresh until a manual reload. Deliberately Server-Sent Events, not
// the previously-declined Socket.io (BLOCKERS.md, "PHASE 1: Framer
// Motion + Socket.io" — this app's PM2 process runs `next start`
// directly, no custom server) — SSE is one-directional (server→client
// only, which is all a dashboard refresh needs) and works as a plain
// Next.js Route Handler with no architecture change. A single 15s
// server-side tick, not per-mutation event wiring across every real
// entry point that touches members/businesses/jobs (registration,
// admin bulk import, etc.) — keeps this robust and low-risk while
// still being real server-initiated push, not client-side polling.
// The real auth check mirrors every other role-gated route in this
// app (adminProcedure's own ctx.session check, just done directly here
// since Route Handlers sit outside the tRPC context).
export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== 'admin') {
    return new Response('Forbidden', { status: 403 });
  }

  const encoder = new TextEncoder();
  let intervalId: ReturnType<typeof setInterval>;

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(`event: connected\ndata: {}\n\n`));
      intervalId = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`event: tick\ndata: {}\n\n`));
        } catch {
          clearInterval(intervalId);
        }
      }, 15_000);
    },
    cancel() {
      clearInterval(intervalId);
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      // Disables nginx response buffering for this stream specifically
      // (this app is proxied through nginx per its own deploy docs) —
      // an app-level header, not an nginx.conf edit, so this needs no
      // shared-VPS-infra sign-off the way past client_max_body_size
      // raises did.
      'X-Accel-Buffering': 'no',
    },
  });
}
