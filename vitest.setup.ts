import '@testing-library/jest-dom/vitest';
import 'dotenv/config';

// Top 5 Priority Technologies session -- `dotenv/config` loads this
// app's real `.env` (DATABASE_URL etc) the exact same way every other
// throwaway `tsx` verification script in this repo already does, so
// the one real `createCaller` router test (`src/server/trpc/routers/
// __tests__/jobs.router.test.ts`) can open a real DB connection without
// a second, parallel env-loading mechanism.
