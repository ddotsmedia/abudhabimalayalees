import { initTRPC, TRPCError } from '@trpc/server';
import superjson from 'superjson';
import { ZodError } from 'zod';
import { auth } from '@/lib/auth';
import { db } from '@/server/db';
import { getClientIp } from '@/lib/get-client-ip';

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
export const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.session.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN' });
  }
  return next({ ctx });
});
