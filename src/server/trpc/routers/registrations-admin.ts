import { z } from 'zod';
import { and, asc, count, desc, eq, getTableColumns, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import { adminProcedure, createTRPCRouter } from '@/server/trpc/trpc';
import { admGroupRegistrations, llhRegistrations } from '@/server/db/schema';
import { LLH_STATUS_VALUES } from '@/server/db/schema/enums';
import { parseMemberNo } from '@/lib/member-number';

// The waiting list and the other lists for both registrations: group members and the LLH card.
const PAGE_SIZE = 50;
const MAX_IDS = 2000;

const TABLES = {
  group: { table: admGroupRegistrations, at: admGroupRegistrations.submittedAt },
  llh: { table: llhRegistrations, at: llhRegistrations.createdAt },
} as const;

const kind = z.enum(['group', 'llh']);
const status = z.enum(LLH_STATUS_VALUES);
const filters = z.object({
  search: z.string().trim().max(100).optional(),
  days: z.union([z.literal(1), z.literal(7), z.literal(30)]).optional(),
  repeated: z.boolean().optional(),
});

/** The same name, or the same WhatsApp number, on more than one registration that is not rejected. */
function repeats(k: z.infer<typeof kind>) {
  const { table } = TABLES[k];
  const name = sql`lower(regexp_replace(trim(${table.fullName}), '\\s+', ' ', 'g'))`;
  const inUse = sql`${table.status}::text <> 'rejected'`;
  return {
    sameName: sql<boolean>`(${name} in (select ${name} from ${table} where ${inUse} group by 1 having count(*) > 1))`,
    samePhone: sql<boolean>`(${table.whatsappNumber} in (select ${table.whatsappNumber} from ${table} where ${inUse} group by 1 having count(*) > 1))`,
  };
}

function conditions(k: z.infer<typeof kind>, f: z.infer<typeof filters>): SQL[] {
  const { table, at } = TABLES[k];
  const out: SQL[] = [];
  if (f.search) {
    const term = `%${f.search.replace(/[\\%_]/g, '\\$&')}%`;
    const no = parseMemberNo(f.search);
    const byNumber = no && no < 2 ** 31 ? sql`${k === 'group' ? admGroupRegistrations.id : llhRegistrations.groupRegistrationId} in (select id from adm_group_registrations where member_no = ${no})` : undefined;
    out.push(or(ilike(table.fullName, term), ilike(table.whatsappNumber, term), ilike(table.uaeLocation, term), ilike(table.keralaLocation, term), byNumber)!);
  }
  if (f.days) out.push(sql`${at} >= localtimestamp - make_interval(days => ${f.days}::int)`);
  if (f.repeated) out.push(or(repeats(k).sameName, repeats(k).samePhone)!);
  return out;
}

export const registrationsAdminRouter = createTRPCRouter({
  list: adminProcedure
    .input(filters.extend({ kind, status: status.optional(), page: z.number().int().min(1).default(1), oldestFirst: z.boolean().optional() }))
    .query(async ({ ctx, input }) => {
      const { table, at } = TABLES[input.kind];
      const base = conditions(input.kind, input);
      const where = and(...base, input.status ? eq(table.status, input.status) : undefined);
      const { sameName, samePhone } = repeats(input.kind);
      const order = input.oldestFirst ? [asc(at), asc(table.id)] : [desc(at), desc(table.id)];
      const offset = (input.page - 1) * PAGE_SIZE;

      const rows =
        input.kind === 'group'
          ? ctx.db
              .select({ ...getTableColumns(admGroupRegistrations), sameName, samePhone, other: sql<string | null>`(select l.status::text from llh_registrations l where l.whatsapp_number = ${admGroupRegistrations.whatsappNumber} limit 1)` })
              .from(admGroupRegistrations)
              .where(where)
              .orderBy(...order)
              .limit(PAGE_SIZE)
              .offset(offset)
              .then((r) => r.map((x) => ({ id: x.id, memberNo: x.memberNo as number | null, fullName: x.fullName, whatsappNumber: x.whatsappNumber, uaeLocation: x.uaeLocation, keralaLocation: x.keralaLocation, profession: x.profession as string | null, status: x.status, at: x.submittedAt, sameName: x.sameName, samePhone: x.samePhone, other: x.other })))
          : ctx.db
              .select({ r: llhRegistrations, memberNo: admGroupRegistrations.memberNo, profession: admGroupRegistrations.profession, sameName, samePhone, other: admGroupRegistrations.status })
              .from(llhRegistrations)
              .leftJoin(admGroupRegistrations, eq(admGroupRegistrations.id, llhRegistrations.groupRegistrationId))
              .where(where)
              .orderBy(...order)
              .limit(PAGE_SIZE)
              .offset(offset)
              .then((r) => r.map(({ r: x, ...j }) => ({ id: x.id, memberNo: j.memberNo, fullName: x.fullName, whatsappNumber: x.whatsappNumber, uaeLocation: x.uaeLocation, keralaLocation: x.keralaLocation, profession: j.profession, status: x.status, at: x.createdAt, sameName: j.sameName, samePhone: j.samePhone, other: j.other as string | null })));

      // The database's own clock, the same one that stamps each registration. Read before the list, so nobody unseen is included.
      const [{ asOf }] = await ctx.db.execute<{ asOf: string }>(sql`select localtimestamp::text as "asOf"`);
      const [items, byStatus] = await Promise.all([rows, ctx.db.select({ status: table.status, n: count() }).from(table).where(and(...base)).groupBy(table.status)]);
      const counts = Object.fromEntries(LLH_STATUS_VALUES.map((s) => [s, byStatus.find((b) => b.status === s)?.n ?? 0])) as Record<(typeof LLH_STATUS_VALUES)[number], number>;
      const total = input.status ? counts[input.status] : Object.values(counts).reduce((a, b) => a + b, 0);
      return { items, counts, total, asOf, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
    }),

  /** Moves the chosen people, or everybody the filters show, to another list. */
  move: adminProcedure
    .input(
      z.object({
        kind,
        to: status,
        target: z.union([
          z.object({ ids: z.array(z.string().uuid()).min(1).max(MAX_IDS) }),
          // `asOf` is when the list was loaded: anyone who registered after that is left waiting, because the admin has not seen them.
          z.object({ from: status, filters, asOf: z.string().regex(/^\d{4}-\d\d-\d\d [\d:.]+$/) }),
        ]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { kind: k, to, target } = input;
      const where = 'ids' in target ? inArray(TABLES[k].table.id, target.ids) : and(...conditions(k, target.filters), eq(TABLES[k].table.status, target.from), sql`${TABLES[k].at} <= ${target.asOf}::timestamp`);
      const moved =
        k === 'group'
          ? await ctx.db.update(admGroupRegistrations).set({ status: to }).where(where).returning({ id: admGroupRegistrations.id })
          : await ctx.db.update(llhRegistrations).set({ status: to, updatedAt: new Date() }).where(where).returning({ id: llhRegistrations.id });
      // The list comes back so the move can be undone. Too many to send back: no undo button.
      return { count: moved.length, ids: moved.length <= MAX_IDS ? moved.map((m) => m.id) : null };
    }),
});
