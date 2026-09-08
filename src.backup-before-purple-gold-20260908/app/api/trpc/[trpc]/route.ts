import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import { appRouter } from '@/server/trpc/root';
import { createTRPCContext } from '@/server/trpc/trpc';
import { createHash } from 'node:crypto';

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: '/api/trpc',
    req,
    router: appRouter,
    createContext: () => createTRPCContext({ headers: req.headers }),
  });

// Optimization Phase 4 — httpBatchLink sends real HTTP GET for every
// `.query()` call (batched, e.g. `/api/trpc/classifieds.list,classifieds.
// getTrendingListings?batch=1&...`), which means a shared/proxy cache
// keys purely on that URL — not on the caller's session cookie. Only
// these two procedures are safe to mark `public`: both are already
// Redis-cached (Optimization Phase 3) and their output doesn't vary by
// viewer. Everything else — most importantly `members.list`, whose
// output is masked per `ctx.userId` (see Phase 3's own audit) — must
// never get a shared cache header here, or one user's masked/personalized
// result could be served back to a different viewer.
const SAFE_CACHEABLE_PATHS = new Set(['classifieds.list', 'classifieds.getTrendingListings']);

function isSafeToCache(pathname: string): boolean {
  const calledPaths = pathname.replace(/^\/api\/trpc\//, '').split(',');
  return calledPaths.length > 0 && calledPaths.every((p) => SAFE_CACHEABLE_PATHS.has(p));
}

async function get(req: Request): Promise<Response> {
  const { pathname } = new URL(req.url);
  const res = await handler(req);

  if (!isSafeToCache(pathname) || res.status !== 200) {
    const headers = new Headers(res.headers);
    headers.set('Cache-Control', 'private, no-store');
    return new Response(res.body, { status: res.status, headers });
  }

  const body = await res.text();
  const etag = `"${createHash('sha256').update(body).digest('hex').slice(0, 27)}"`;
  const headers = new Headers(res.headers);
  headers.set('ETag', etag);
  headers.set('Cache-Control', 'public, max-age=300, must-revalidate');

  if (req.headers.get('if-none-match') === etag) {
    headers.delete('content-length');
    return new Response(null, { status: 304, headers });
  }

  return new Response(body, { status: res.status, headers });
}

export { get as GET, handler as POST };
