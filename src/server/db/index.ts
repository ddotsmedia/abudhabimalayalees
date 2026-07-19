import { drizzle } from 'drizzle-orm/postgres-js';
import type { Logger } from 'drizzle-orm/logger';
import postgres from 'postgres';
import * as schema from './schema';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is not set');
}

// Optimization Phase 1 — task 1's "enable Drizzle query logging (debug
// mode)." Opt-in via DEBUG_SQL, not always-on: this is a shared
// production DB (see docker-compose), and unconditional per-query
// console logging would both spam PM2's log file and risk leaking raw
// query parameter values (real user input in some cases) into logs by
// default. Deliberately doesn't fabricate a per-query duration —
// drizzle's `Logger` interface only ever hands back query text/params
// at dispatch time, not a completion hook, so there's no real timing
// to attach without wrapping the driver itself. Query *timing* for
// this phase's actual profiling work came from `EXPLAIN ANALYZE`
// against real query plans instead (see BLOCKERS.md) — this logger is
// for seeing *what* ran and spotting an obvious N+1 fan-out (many
// near-identical queries logged back to back for one request), not
// for per-query stopwatching.
class DebugSqlLogger implements Logger {
  logQuery(query: string, params: unknown[]): void {
    console.log(`[sql] ${query}`, params.length ? params : '');
  }
}

const client = postgres(connectionString);
export const db = drizzle(client, {
  schema,
  logger: process.env.DEBUG_SQL === 'true' ? new DebugSqlLogger() : false,
});
