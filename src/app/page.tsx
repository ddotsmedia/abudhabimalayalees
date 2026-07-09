import { getServerCaller } from '@/lib/trpc/server';

export default async function Home() {
  let dbConnected = false;
  let dbError: string | null = null;
  try {
    const caller = await getServerCaller();
    const health = await caller.health.check();
    dbConnected = health.dbConnected;
  } catch (err) {
    dbError = err instanceof Error ? err.message : 'Unknown error';
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
      <span className="rounded-full bg-brand-gold/15 px-4 py-1 text-sm font-medium text-brand-maroon">
        Phase 0 &mdash; Scaffold
      </span>
      <h1 className="text-3xl font-semibold text-brand-maroon sm:text-4xl">
        Abu Dhabi Malayalees Community
      </h1>
      <p className="max-w-md text-base text-neutral-600">
        Rebuild stack is booted: Next.js 16, tRPC, Drizzle, Better Auth, Postgres and Redis are wired.
        No design yet &mdash; this page only confirms the stack works end to end.
      </p>
      <div className="rounded-lg border border-brand-teal/30 bg-white px-6 py-4 text-sm">
        Database connection:{' '}
        <span className={dbConnected ? 'font-semibold text-brand-teal' : 'font-semibold text-red-600'}>
          {dbConnected ? 'connected' : `failed${dbError ? ` (${dbError})` : ''}`}
        </span>
      </div>
    </main>
  );
}
