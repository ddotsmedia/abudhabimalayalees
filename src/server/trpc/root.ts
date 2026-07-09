import { createTRPCRouter, createCallerFactory } from '@/server/trpc/trpc';
import { healthRouter } from '@/server/trpc/routers/health';

export const appRouter = createTRPCRouter({
  health: healthRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);
