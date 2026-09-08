import { initTRPC, TRPCError } from '@trpc/server';
import superjson from 'superjson';
import { ZodError } from 'zod';
import { auth } from '@/lib/auth';
import { db } from '@/server/db';
import { getClientIp } from '@/lib/get-client-ip';
import { logAdminAction } from '@/lib/admin-audit';

export async function createTRPCContext(opts?: { headers?: Headers }) {
  const session = opts?.headers
    ? await auth.api.getSession({ headers: opts.headers })
    : null;
  return {
    db,
    session,
    userId: session?.user?.id ?? null,
    headers: opts?.headers,
    clientIp: getClientIp(opts?.headers),
  };
}

const t = initTRPC
  .context<Awaited<ReturnType<typeof createTRPCContext>>>()
  .create({
    transformer: superjson,
    errorFormatter({ shape, error }) {
      return {
        ...shape,
        data: {
          ...shape.data,
          zodError: error.cause instanceof ZodError ? error.cause.flatten() : null,
        },
      };
    },
  });

export const createTRPCRouter = t.router;
export const createCallerFactory = t.createCallerFactory;
export const publicProcedure = t.procedure;

// Optimization Phase 3 task 5 — "log cache hit/miss rates via tRPC
// middleware." Real middleware (measures wall-clock duration around
// `next()`, the standard, safe use of tRPC middleware), but it doesn't
// try to skip `next()` to serve a cached response itself — see
// src/lib/cache.ts's own comment for why that response-hijacking
// pattern relies on tRPC's undocumented internal middleware-result
// shape rather than public API. The procedure body still does the
// actual Redis get/compute/set via `getOrSetCache`; this middleware
// just adds a `cacheEvent` marker onto ctx that call sets `.outcome`
// on, then logs the outcome + real request duration once `next()`
// resolves — genuine before/after instrumentation, not a guess.
export const cachedProcedure = publicProcedure.use(async ({ path, next, ctx }) => {
  const cacheEvent: { outcome: 'hit' | 'miss' | null } = { outcome: null };
  const start = Date.now();
  const result = await next({ ctx: { ...ctx, cacheEvent } });
  if (cacheEvent.outcome) {
    const durationMs = Date.now() - start;
    console.log(`[cache] path=${path} outcome=${cacheEvent.outcome} durationMs=${durationMs}`);
  }
  return result;
});

export const protectedProcedure = publicProcedure.use(({ ctx, next }) => {
  if (!ctx.session?.user || !ctx.userId) {
    throw new TRPCError({ code: 'UNAUTHORIZED' });
  }
  return next({ ctx: { ...ctx, userId: ctx.userId, session: ctx.session } });
});

// The real security boundary for every /admin mutation (Phase 7 task 7) —
// the page-level role check in src/app/admin/layout.tsx is UX only, not
// enforcement. Layered on protectedProcedure so an unauthenticated caller
// still gets UNAUTHORIZED rather than FORBIDDEN (doesn't leak whether
// admin-only resources exist to signed-out callers).
//
// Admin Panel Upgrade — also the single choke point every admin mutation
// already passes through, so it's where automatic audit logging lives
// (src/lib/admin-audit.ts) rather than instrumenting each of admin.ts's
// ~80 procedures by hand. Only `type === 'mutation'` is logged (queries
// are reads, not admin "actions"), and only once `next()` has resolved
// without throwing — a rejected/thrown mutation never reaches the log
// call, so this is an "admin did X" log, not a request log. Logging
// itself is fire-and-forget (not awaited) so a slow/failed audit write
// can never add latency to, or fail, the real admin action.
export const adminProcedure = protectedProcedure.use(async ({ ctx, next, path, type, getRawInput }) => {
  if (ctx.session.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN' });
  }
  const result = await next({ ctx });
  if (type === 'mutation') {
    void (async () => {
      const input = await getRawInput().catch(() => undefined);
      await logAdminAction({ adminId: ctx.userId, path, input, ipAddress: ctx.clientIp ?? null });
    })();
  }
  return result;
});
