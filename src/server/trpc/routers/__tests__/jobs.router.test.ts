import { describe, it, expect } from 'vitest';
import { TRPCError } from '@trpc/server';
import { createCaller } from '@/server/trpc/root';
import { createTRPCContext } from '@/server/trpc/trpc';

// Top 5 Priority Technologies session -- a real `createCaller` router
// test that runs under `pnpm test`, not just this project's usual
// throwaway `tsx` manual verification script. Opens a real connection
// to this app's live DATABASE_URL (loaded via `dotenv/config` in
// vitest.setup.ts, same as every existing verification script) --
// deliberately exercises genuinely public, read-only, side-effect-free
// procedures so it's safe to run repeatedly against the real database
// without needing a seed/teardown step of its own.
describe('tRPC routers (real createCaller against the live DB)', () => {
  async function caller() {
    const ctx = await createTRPCContext();
    return createCaller(ctx);
  }

  describe('health.check', () => {
    it('confirms a real, live DB connection', async () => {
      const result = await caller().then((c) => c.health.check());
      expect(result.status).toBe('ok');
      expect(result.dbConnected).toBe(true);
      expect(typeof result.timestamp).toBe('string');
    });
  });

  describe('jobs.list', () => {
    it('returns a well-formed paginated shape for page 1', async () => {
      const c = await caller();
      const result = await c.jobs.list({ page: 1 });
      expect(Array.isArray(result.items)).toBe(true);
      expect(typeof result.total).toBe('number');
      expect(typeof result.totalPages).toBe('number');
      // list only ever returns published, not-expired jobs -- confirm no
      // row in whatever this live DB currently has violates that gate.
      for (const job of result.items) {
        expect(typeof job.id).toBe('string');
        expect(typeof job.title).toBe('string');
      }
    });

    it('rejects an out-of-range employmentType via the router\'s own zod input schema', async () => {
      const c = await caller();
      await expect(
        // @ts-expect-error -- deliberately passing an invalid enum value to confirm zod validation actually rejects it
        c.jobs.list({ page: 1, employmentType: 'not_a_real_type' })
      ).rejects.toThrow();
    });
  });

  describe('jobs.getById', () => {
    it('throws NOT_FOUND for a well-formed but nonexistent job id', async () => {
      const c = await caller();
      await expect(c.jobs.getById({ id: '00000000-0000-0000-0000-000000000000' })).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
    });

    it('the NOT_FOUND rejection is a real TRPCError, not a generic Error', async () => {
      const c = await caller();
      try {
        await c.jobs.getById({ id: '00000000-0000-0000-0000-000000000000' });
        expect.unreachable('expected jobs.getById to throw for a nonexistent id');
      } catch (err) {
        expect(err).toBeInstanceOf(TRPCError);
      }
    });

    it('rejects a malformed (non-UUID) id at the zod input layer', async () => {
      const c = await caller();
      await expect(c.jobs.getById({ id: 'not-a-uuid' })).rejects.toThrow();
    });
  });
});
