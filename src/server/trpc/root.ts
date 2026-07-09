import { createTRPCRouter, createCallerFactory } from '@/server/trpc/trpc';
import { healthRouter } from '@/server/trpc/routers/health';
import { membersRouter } from '@/server/trpc/routers/members';

export const appRouter = createTRPCRouter({
  health: healthRouter,
  members: membersRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);
