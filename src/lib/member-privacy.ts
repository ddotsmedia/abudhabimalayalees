import { sql } from 'drizzle-orm';

/**
 * Which members may appear in lists, search, suggestions and sitemaps on the public site.
 * Owner decision, 23 Dec 2026: none. Registered members are visible to admins only.
 * Every public list uses this one condition. A single profile is opened through `ownMemberProcedure` (trpc.ts).
 */
export const publicMemberWhere = sql`false`;
