import { INDIA, KERALA } from '@/lib/home';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, asc, desc, eq, ilike, inArray, ne, or, sql, type SQL } from 'drizzle-orm';
import { adminProcedure, createTRPCRouter } from '@/server/trpc/trpc';
import type { db as Db } from '@/server/db';
import { admGroupRegistrations, cardApplications, llhRegistrations, networkProfiles, privilegeCards, registrationEvents, user } from '@/server/db/schema';
import { LLH_STATUS_VALUES } from '@/server/db/schema/enums';
import { editCardOnly, editMember } from '@/server/member-edit';
import { notifyRejected, rejectionMessage } from '@/server/rejection';
import { normalizeUaeWhatsapp } from '@/lib/llh-validation';
import { parseMemberNo } from '@/lib/member-number';
import { groupDuplicates, type DuplicatePerson } from '@/lib/duplicate-groups';
import { AREA_NAMES, DISTRICT_NAMES, areaPattern, districtPattern, tallyAreas, tallyDistricts, tallyJobs } from '@/lib/registration-tally';

// The waiting list and the other lists for both registrations: group members and the LLH card.
const PAGE_SIZE = 50;
const MAX_IDS = 2000;

const TABLES = {
  group: { table: admGroupRegistrations, at: admGroupRegistrations.submittedAt },
  llh: { table: llhRegistrations, at: llhRegistrations.createdAt },
} as const;

const kind = z.enum(['group', 'llh']);
type Kind = z.infer<typeof kind>;
const status = z.enum(LLH_STATUS_VALUES);
type Status = z.infer<typeof status>;
const text = z.string().trim().min(1).max(100);
const memberNo = z.number().int().min(1).max(2 ** 31 - 1);
const day = z.string().regex(/^\d{4}-\d\d-\d\d$/).refine((v) => !Number.isNaN(Date.parse(v)));
const filters = z.object({
  search: z.string().trim().max(100).optional(),
  days: z.union([z.literal(1), z.literal(7), z.literal(30)]).optional(),
  /** ok: the automatic check found nothing. look: it found something. repeated: possible duplicates. */
  check: z.enum(['ok', 'look', 'repeated']).optional(),
  // Advanced search. Everything that is filled in must fit.
  name: text.optional(),
  phone: z.string().trim().max(30).optional(),
  memberFrom: memberNo.optional(),
  memberTo: memberNo.optional(),
  area: z.string().refine((v) => AREA_NAMES.includes(v)).optional(),
  district: z.string().refine((v) => DISTRICT_NAMES.includes(v)).optional(),
  place: text.optional(),
  profession: text.optional(),
  /** Group members: the LLH card with the same WhatsApp number. Card applicants: the membership. */
  other: z.enum(['none', ...LLH_STATUS_VALUES]).optional(),
  account: z.boolean().optional(),
  from: day.optional(),
  to: day.optional(),
});
const target = z.object({ kind, id: z.string().uuid() });

/** A column with its table name. Drizzle leaves the table name out in a select list, and inside a subquery that would mean another table's column. */
const col = (k: Kind, name: 'id' | 'status' | 'whatsapp_number' | 'group_registration_id') => sql.raw(`"${k === 'group' ? 'adm_group_registrations' : 'llh_registrations'}"."${name}"`);

const cleanName = (k: Kind) => sql`lower(regexp_replace(trim(${TABLES[k].table.fullName}), '\\s+', ' ', 'g'))`;

/** What the automatic check found. The admin still decides. */
function checks(k: Kind) {
  const { table } = TABLES[k];
  const name = cleanName(k);
  const inUse = sql`${table.status}::text <> 'rejected'`;
  // The same name, or the same WhatsApp number, on more than one registration that is not rejected.
  // A name an admin has marked "different people" is left alone, until somebody new registers with it.
  const unchecked = sql`not exists (select 1 from registration_events e where e.kind = ${k} and e.registration_id = ${col(k, 'id')} and e.action = 'distinct')`;
  const sameName = sql<boolean>`(${name} in (select ${name} from ${table} where ${inUse} group by 1 having count(*) > 1 and bool_or(${unchecked})))`;
  const samePhone = sql<boolean>`(${table.whatsappNumber} in (select ${table.whatsappNumber} from ${table} where ${inUse} group by 1 having count(*) > 1))`;
  const badName = sql`(${name} !~ '[^ .]{2,}.* .*[^ .]' or ${name} ~ '[0-9@<>]')`;
  const badPhone = sql`(${table.whatsappNumber} !~ '^[+]9715[0-9]{8}$')`;
  const memberOut = k === 'llh' ? sql`exists (select 1 from adm_group_registrations m where m.id = ${col(k, 'group_registration_id')} and m.status::text = 'rejected')` : sql`false`;
  const notKerala = sql<boolean>`exists (select 1 from adm_group_registrations h where h.id = ${col(k, k === 'group' ? 'id' : 'group_registration_id')} and h.home_country is not null and (h.home_country !~* ${INDIA} or coalesce(h.home_state, '') !~* ${KERALA}))`;
  const issues = sql<Issue[]>`to_jsonb(array_remove(array[case when ${sameName} then 'sameName' end, case when ${samePhone} then 'samePhone' end, case when ${badName} then 'name' end, case when ${badPhone} then 'phone' end, case when ${memberOut} then 'member' end, case when ${notKerala} then 'home' end], null))`;
  return { issues, repeated: sql<boolean>`(${sameName} or ${samePhone})`, look: sql<boolean>`(${sameName} or ${samePhone} or ${badName} or ${badPhone} or ${memberOut} or ${notKerala})` };
}
export type Issue = 'sameName' | 'samePhone' | 'name' | 'phone' | 'member' | 'home';

const like = (word: string) => `%${word.replace(/[\\%_]/g, '\\$&')}%`;
/** The day in Abu Dhabi. */
const dayOf = (at: SQL | (typeof TABLES)[Kind]['at']) => sql`((${at} at time zone current_setting('TimeZone')) at time zone 'Asia/Dubai')::date`;
/** Something true for the group membership `m` of this person. */
const ofMember = (k: Kind, test: SQL) => sql`exists (select 1 from adm_group_registrations m where m.id = ${col(k, k === 'group' ? 'id' : 'group_registration_id')} and ${test})`;
/** "050 123 4567", "+971 50 123 4567", "00971501234567" and "4567" all find +971501234567. */
function byPhone(k: Kind, typed: string): SQL | undefined {
  const all = typed.replace(/\D/g, '');
  const digits = all.replace(/^(00971|971|0)/, '') || all;
  return digits ? ilike(TABLES[k].table.whatsappNumber, `%${digits}%`) : undefined;
}

function conditions(k: Kind, f: z.infer<typeof filters>): SQL[] {
  const { table, at } = TABLES[k];
  const out: SQL[] = [];
  if (f.search) {
    // "050 123 4567" and "ADM 12" belong together; other words may each be found in a different place ("Sherin Musaffah").
    const whole = parseMemberNo(f.search) || !/[^\d\s+()-]/.test(f.search);
    for (const word of whole ? [f.search] : f.search.split(/[\s,]+/).filter(Boolean)) {
      const no = parseMemberNo(word);
      out.push(or(
        ilike(table.fullName, like(word)), ilike(table.uaeLocation, like(word)), ilike(table.keralaLocation, like(word)), ofMember(k, sql`m.profession ilike ${like(word)}`),
        /[^\d\s+()-]/.test(word) ? undefined : byPhone(k, word),
        no && no < 2 ** 31 ? ofMember(k, sql`m.member_no = ${no}`) : undefined
      )!);
    }
  }
  if (f.days) out.push(sql`${at} >= localtimestamp - make_interval(days => ${f.days}::int)`);
  if (f.name) for (const word of f.name.split(/\s+/)) out.push(ilike(table.fullName, like(word)));
  if (f.phone) out.push(byPhone(k, f.phone) ?? sql`false`);
  if (f.memberFrom) out.push(ofMember(k, sql`m.member_no >= ${f.memberFrom}`));
  if (f.memberTo) out.push(ofMember(k, sql`m.member_no <= ${f.memberTo}`));
  if (f.place) out.push(or(ilike(table.uaeLocation, like(f.place)), ilike(table.keralaLocation, like(f.place)))!);
  if (f.profession) out.push(ofMember(k, sql`m.profession ilike ${like(f.profession)}`));
  const area = f.area && areaPattern(f.area);
  if (area) out.push(sql`(${table.uaeLocation} ~* ${area.is}${area.not ? sql` and ${table.uaeLocation} !~* ${area.not}` : sql``})`);
  const district = f.district && districtPattern(f.district);
  if (district) {
    const last = sql`regexp_replace(${table.keralaLocation}, '^.*,', '')`;
    out.push(sql`(${last} ~* ${district.is} or (${last} !~* ${district.any} and ${table.keralaLocation} ~* ${district.is}))`);
  }
  if (f.other) {
    const wanted = f.other === 'none' ? sql`` : sql` and x.status::text = ${f.other}`;
    const found = k === 'group' ? sql`exists (select 1 from llh_registrations x where x.whatsapp_number = ${col(k, 'whatsapp_number')}${wanted})` : sql`exists (select 1 from adm_group_registrations x where x.id = ${col(k, 'group_registration_id')}${wanted})`;
    out.push(f.other === 'none' ? sql`not ${found}` : found);
  }
  if (f.account !== undefined) out.push(f.account ? ofMember(k, sql`m.user_id is not null`) : sql`not ${ofMember(k, sql`m.user_id is not null`)}`);
  if (f.from) out.push(sql`${dayOf(at)} >= ${f.from}::date`);
  if (f.to) out.push(sql`${dayOf(at)} <= ${f.to}::date`);
  if (f.check === 'repeated') out.push(checks(k).repeated);
  if (f.check === 'look') out.push(checks(k).look);
  if (f.check === 'ok') out.push(sql`not ${checks(k).look}`);
  return out;
}

/** Messaged on WhatsApp since this person was last put in the list they are in now. */
const messaged = (k: Kind) => sql<boolean>`exists (select 1 from registration_events e where e.kind = ${k} and e.registration_id = ${col(k, 'id')} and e.action = 'message' and e.created_at >= coalesce((select max(a.created_at) from registration_events a where a.kind = ${k} and a.registration_id = ${col(k, 'id')} and a.action = ${col(k, 'status')}::text), '-infinity'))`;

type Page = { where: SQL | undefined; oldestFirst?: boolean; limit: number; offset?: number };

/** One shape for both registrations. */
type Person = {
  id: string; fullName: string; whatsappNumber: string; uaeLocation: string; keralaLocation: string; status: Status; at: Date;
  issues: Issue[]; messaged: boolean; /** The member changed something since an admin last moved this person. */ edited: boolean; reason: string | null; /** What a rejected member was told. */ rejection: string | null; memberNo: number | null; profession: string | null;
  /** The other registration: the LLH card of a group member, or the membership of a card applicant. */
  other: Status | null; hasAccount: boolean;
};
async function people(db: typeof Db, k: Kind, { where, oldestFirst, limit, offset = 0 }: Page): Promise<Person[]> {
  const { table, at } = TABLES[k];
  const order = oldestFirst ? [asc(at), asc(table.id)] : [desc(at), desc(table.id)];
  const reason = sql<string | null>`case when ${table.status}::text = 'rejected' then (select e.text from registration_events e where e.kind = ${k} and e.registration_id = ${col(k, 'id')} and e.action = 'rejected' order by e.created_at desc limit 1) end`;
  const edited = sql<boolean>`exists (select 1 from registration_events e where e.kind = ${k} and e.registration_id = ${col(k, 'id')} and e.action = 'edited' and e.admin_id is null and e.created_at > coalesce((select max(a.created_at) from registration_events a where a.kind = ${k} and a.registration_id = ${col(k, 'id')} and a.action in ('pending', 'contacted', 'completed', 'rejected')), '-infinity'))`;
  const base = { id: table.id, fullName: table.fullName, whatsappNumber: table.whatsappNumber, uaeLocation: table.uaeLocation, keralaLocation: table.keralaLocation, status: table.status, at, issues: checks(k).issues, messaged: messaged(k), edited, reason, rejection: rejectionMessage(k) };
  if (k === 'group') {
    const rows = await db
      .select({ ...base, memberNo: sql<number | null>`${admGroupRegistrations.memberNo}`, profession: sql<string | null>`${admGroupRegistrations.profession}`, other: sql<Status | null>`(select l.status::text from llh_registrations l where l.whatsapp_number = ${col('group', 'whatsapp_number')} limit 1)`, hasAccount: sql<boolean>`${admGroupRegistrations.userId} is not null` })
      .from(admGroupRegistrations).where(where).orderBy(...order).limit(limit).offset(offset);
    return rows as Person[];
  }
  // Drizzle calls every column of the first table nullable here because the table is picked at run time; they are not.
  const rows = await db
    .select({ ...base, memberNo: sql<number | null>`${admGroupRegistrations.memberNo}`, profession: sql<string | null>`${admGroupRegistrations.profession}`, other: sql<Status | null>`${admGroupRegistrations.status}::text`, hasAccount: sql<boolean>`${admGroupRegistrations.userId} is not null` })
    .from(llhRegistrations).leftJoin(admGroupRegistrations, eq(admGroupRegistrations.id, llhRegistrations.groupRegistrationId)).where(where).orderBy(...order).limit(limit).offset(offset);
  return rows as Person[];
}

/** People who come after this one, oldest first. Still right after that person has been moved to another list. */
function after(k: Kind, id: string | undefined): SQL | undefined {
  if (!id) return undefined;
  const { table, at } = TABLES[k];
  return sql`(${at}, ${table.id}) > (select ${sql.raw(k === 'group' ? 'x.submitted_at' : 'x.created_at')}, x.id from ${table} x where x.id = ${id})`;
}

export const registrationsAdminRouter = createTRPCRouter({
  list: adminProcedure
    .input(filters.extend({ kind, status: status.optional(), page: z.number().int().min(1).default(1), pageSize: z.union([z.literal(25), z.literal(50), z.literal(100)]).default(PAGE_SIZE), oldestFirst: z.boolean().optional() }))
    .query(async ({ ctx, input }) => {
      const { table } = TABLES[input.kind];
      const { repeated, look } = checks(input.kind);
      const where = and(...conditions(input.kind, input), input.status ? eq(table.status, input.status) : undefined);

      // The database's own clock, the same one that stamps each registration. Read before the list, so nobody unseen is included.
      const [{ asOf }] = await ctx.db.execute<{ asOf: string }>(sql`select localtimestamp::text as "asOf"`);
      const [items, groups] = await Promise.all([
        people(ctx.db, input.kind, { where, oldestFirst: input.oldestFirst, limit: input.pageSize, offset: (input.page - 1) * input.pageSize }),
        ctx.db.select({ status: table.status, look, repeated, n: sql<number>`count(*)::int` }).from(table).where(and(...conditions(input.kind, { ...input, check: undefined }))).groupBy(sql`1, 2, 3`),
      ]);
      const add = (keep: (g: (typeof groups)[number]) => boolean) => groups.filter(keep).reduce((n, g) => n + g.n, 0);
      const shown = (g: (typeof groups)[number]) => (input.check === 'ok' ? !g.look : input.check === 'look' ? g.look : input.check === 'repeated' ? g.repeated : true);
      const inList = (g: (typeof groups)[number]) => !input.status || g.status === input.status;
      const counts = Object.fromEntries(LLH_STATUS_VALUES.map((s) => [s, add((g) => g.status === s && shown(g))])) as Record<Status, number>;
      const byCheck = { all: add(inList), ok: add((g) => inList(g) && !g.look), look: add((g) => inList(g) && g.look), repeated: add((g) => inList(g) && g.repeated) };
      const total = add((g) => inList(g) && shown(g));
      return { items, counts, byCheck, total, asOf, totalPages: Math.max(1, Math.ceil(total / input.pageSize)) };
    }),

  /** The next waiting people, oldest first, for looking at one person at a time. */
  queue: adminProcedure.input(filters.extend({ kind, afterId: z.string().uuid().optional() })).query(async ({ ctx, input }) => {
    const where = and(...conditions(input.kind, input), eq(TABLES[input.kind].table.status, 'pending'), after(input.kind, input.afterId));
    return people(ctx.db, input.kind, { where, oldestFirst: true, limit: PAGE_SIZE });
  }),

  /** Approved people, or rejected people with a note, who have not had a WhatsApp message yet. */
  toMessage: adminProcedure.input(z.object({ kind, status: z.enum(['completed', 'rejected']), afterId: z.string().uuid().optional() })).query(async ({ ctx, input }) => {
    const { table } = TABLES[input.kind];
    const waiting = and(eq(table.status, input.status), sql`not ${messaged(input.kind)}`, input.status === 'rejected' ? sql`${rejectionMessage(input.kind)} is not null` : undefined);
    const [items, total] = await Promise.all([
      people(ctx.db, input.kind, { where: and(waiting, after(input.kind, input.afterId)), oldestFirst: true, limit: PAGE_SIZE }),
      ctx.db.$count(table, waiting),
    ]);
    return { items, total };
  }),

  /** This person and everybody with the same name or WhatsApp number who is not rejected. */
  duplicates: adminProcedure.input(target).query(async ({ ctx, input: { kind: k, id } }) => {
    const { table } = TABLES[k];
    const [me] = await ctx.db.select({ name: sql<string>`${cleanName(k)}`, phone: table.whatsappNumber }).from(table).where(eq(table.id, id)).limit(1);
    if (!me) throw new TRPCError({ code: 'NOT_FOUND', message: 'Registration not found' });
    return people(ctx.db, k, { where: and(ne(table.status, 'rejected'), or(sql`${cleanName(k)} = ${me.name}`, eq(table.whatsappNumber, me.phone))), oldestFirst: true, limit: 12 });
  }),

  /** Every possible duplicate in one place: the same name or WhatsApp number, whichever list they are in. */
  duplicateGroups: adminProcedure.input(z.object({ kind })).query(async ({ ctx, input: { kind: k } }) => {
    const { table, at } = TABLES[k];
    const own = { id: table.id, fullName: table.fullName, whatsappNumber: table.whatsappNumber, uaeLocation: table.uaeLocation, keralaLocation: table.keralaLocation, status: table.status, at, memberNo: sql<number | null>`${admGroupRegistrations.memberNo}`, profession: sql<string | null>`${admGroupRegistrations.profession}`, hasAccount: sql<boolean>`${admGroupRegistrations.userId} is not null` };
    const where = and(ne(table.status, 'rejected'), checks(k).repeated);
    const query = k === 'group' ? ctx.db.select(own).from(admGroupRegistrations) : ctx.db.select(own).from(llhRegistrations).leftJoin(admGroupRegistrations, eq(admGroupRegistrations.id, llhRegistrations.groupRegistrationId));
    const rows = await query.where(where).orderBy(asc(at), asc(table.id)).limit(MAX_IDS);
    return groupDuplicates(rows as DuplicatePerson[]);
  }),

  /** The admin looked: these share a name but are not the same person. Nothing else about them changes. */
  differentPeople: adminProcedure.input(z.object({ kind, ids: z.array(z.string().uuid()).min(2).max(MAX_IDS) })).mutation(async ({ ctx, input }) => {
    await ctx.db.insert(registrationEvents).values(input.ids.map((id) => ({ kind: input.kind, registrationId: id, action: 'distinct', adminId: ctx.userId })));
    return { ok: true };
  }),

  /** Everything known about one person: both registrations, the website account, and what admins did. */
  details: adminProcedure.input(target).query(async ({ ctx, input: { kind: k, id } }) => {
    const [person] = await people(ctx.db, k, { where: eq(TABLES[k].table.id, id), limit: 1 });
    if (!person) throw new TRPCError({ code: 'NOT_FOUND', message: 'Registration not found' });
    const member =
      k === 'group'
        ? eq(admGroupRegistrations.id, id)
        : sql`${admGroupRegistrations.id} = (select l.group_registration_id from llh_registrations l where l.id = ${id})`;
    const theirs = sql`(select m.id from adm_group_registrations m where m.id = ${k === 'group' ? sql`${id}::uuid` : sql`(select l.group_registration_id from llh_registrations l where l.id = ${id})`})`;
    const [[account], history, [network], cards] = await Promise.all([
      ctx.db.select({ name: user.name, email: user.email, since: user.createdAt }).from(admGroupRegistrations).innerJoin(user, eq(user.id, admGroupRegistrations.userId)).where(member).limit(1),
      ctx.db
        .select({ id: registrationEvents.id, action: registrationEvents.action, text: registrationEvents.text, at: registrationEvents.createdAt, by: user.name })
        .from(registrationEvents)
        .leftJoin(user, eq(user.id, registrationEvents.adminId))
        .where(and(eq(registrationEvents.kind, k), eq(registrationEvents.registrationId, id)))
        .orderBy(desc(registrationEvents.createdAt))
        .limit(50),
      ctx.db.select({ id: networkProfiles.id, status: networkProfiles.status, visible: networkProfiles.visible, jobTitle: networkProfiles.jobTitle }).from(networkProfiles).innerJoin(admGroupRegistrations, eq(admGroupRegistrations.userId, networkProfiles.userId)).where(member).limit(1),
      ctx.db.select({ company: privilegeCards.company, status: cardApplications.status }).from(cardApplications).innerJoin(privilegeCards, eq(privilegeCards.id, cardApplications.cardId)).where(eq(cardApplications.memberId, theirs)),
    ]);
    return { person, account: account ?? null, history, network: network ?? null, cards };
  }),

  /** Numbers and charts. Days are counted in Abu Dhabi time. */
  progress: adminProcedure.input(z.object({ kind })).query(async ({ ctx, input: { kind: k } }) => {
    const { table, at } = TABLES[k];
    const today = sql`(now() at time zone 'Asia/Dubai')::date`;
    const day = dayOf(at);
    const [[n], [approved], perDay, places] = await Promise.all([
      ctx.db.select({ total: sql<number>`count(*)::int`, waiting: sql<number>`(count(*) filter (where ${table.status} = 'pending'))::int`, newToday: sql<number>`(count(*) filter (where ${day} = ${today}))::int` }).from(table),
      ctx.db.select({ n: sql<number>`count(distinct ${registrationEvents.registrationId})::int` }).from(registrationEvents).innerJoin(table, eq(table.id, registrationEvents.registrationId)).where(and(eq(registrationEvents.kind, k), eq(registrationEvents.action, 'completed'), eq(table.status, 'completed'), sql`(${registrationEvents.createdAt} at time zone 'Asia/Dubai')::date = ${today}`)),
      ctx.db.execute<{ day: string; n: number }>(sql`select to_char(d, 'YYYY-MM-DD') as day, coalesce(c.n, 0)::int as n from generate_series(${today} - 13, ${today}, interval '1 day') d left join (select ${day} as day, count(*) as n from ${table} group by 1) c on c.day = d::date order by d`),
      k === 'group'
        ? ctx.db.select({ uae: admGroupRegistrations.uaeLocation, kerala: admGroupRegistrations.keralaLocation, job: sql<string | null>`${admGroupRegistrations.profession}` }).from(admGroupRegistrations).where(sql`${admGroupRegistrations.status}::text <> 'rejected'`)
        : ctx.db.select({ uae: llhRegistrations.uaeLocation, kerala: llhRegistrations.keralaLocation, job: sql<string | null>`${admGroupRegistrations.profession}` }).from(llhRegistrations).leftJoin(admGroupRegistrations, eq(admGroupRegistrations.id, llhRegistrations.groupRegistrationId)).where(sql`${llhRegistrations.status}::text <> 'rejected'`),
    ]);
    return { ...n, approvedToday: approved.n, perDay: [...perDay], areas: tallyAreas(places.map((p) => p.uae)), districts: tallyDistricts(places.map((p) => p.kerala)), jobs: tallyJobs(places.map((p) => p.job)) };
  }),

  /** Moves the chosen people, or everybody the filters show, to another list. */
  move: adminProcedure
    .input(
      z.object({
        kind,
        to: status,
        /** For admins only. */
        reason: z.string().trim().max(200).optional(),
        /** Shown to the rejected member. */
        message: z.string().trim().max(400).optional(),
        target: z.union([
          z.object({ ids: z.array(z.string().uuid()).min(1).max(MAX_IDS) }),
          // `asOf` is when the list was loaded: anyone who registered after that is left waiting, because the admin has not seen them.
          z.object({ from: status, filters, asOf: z.string().regex(/^\d{4}-\d\d-\d\d [\d:.]+$/) }),
        ]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { kind: k, to, target: t } = input;
      const { table, at } = TABLES[k];
      const chosen = 'ids' in t ? inArray(table.id, t.ids) : and(...conditions(k, t.filters), eq(table.status, t.from), sql`${at} <= ${t.asOf}::timestamp`);
      const where = and(chosen, ne(table.status, to));
      const message = to === 'rejected' ? input.message : undefined;
      const result = await ctx.db.transaction(async (tx) => {
        const moved =
          k === 'group'
            ? await tx.update(admGroupRegistrations).set({ status: to }).where(where).returning({ id: admGroupRegistrations.id })
            : await tx.update(llhRegistrations).set({ status: to, updatedAt: new Date() }).where(where).returning({ id: llhRegistrations.id });
        const ids = moved.map((m) => m.id);
        if (ids.length) await tx.execute(sql`insert into registration_events (kind, registration_id, action, text, admin_id) select ${k}, v::uuid, ${to}, ${(to === 'rejected' && input.reason) || null}, ${ctx.userId} from jsonb_array_elements_text(${JSON.stringify(ids)}::jsonb) v`);
        if (ids.length && message) await tx.execute(sql`insert into registration_events (kind, registration_id, action, text, admin_id) select ${k}, v::uuid, 'told', ${message}, ${ctx.userId} from jsonb_array_elements_text(${JSON.stringify(ids)}::jsonb) v`);
        // The list comes back so the move can be undone. Too many to send back: no undo button.
        return { count: ids.length, ids: ids.length <= MAX_IDS ? ids : null };
      });
      if (message && result.ids?.length) await notifyRejected(ctx.db, k, result.ids, message);
      return result;
    }),

  /** An admin corrects somebody's details. The list the person is in does not change. */
  edit: adminProcedure
    .input(target.extend({ changes: z.object({ fullName: z.string().trim().min(2).max(200), whatsappNumber: z.string().trim().max(20), uaeLocation: z.string().trim().min(2).max(120), keralaLocation: z.string().trim().min(2).max(120), profession: z.string().trim().min(2).max(150) }).partial() }))
    .mutation(async ({ ctx, input: { kind: k, id, changes } }) => {
      const whatsappNumber = changes.whatsappNumber ? normalizeUaeWhatsapp(changes.whatsappNumber) : undefined;
      if (whatsappNumber === null) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Enter the WhatsApp number as +9715xxxxxxxx.' });
      const all = { ...changes, whatsappNumber };
      if (k === 'group') return editMember(ctx.db, id, all, ctx.userId);
      const [card] = await ctx.db.select({ member: llhRegistrations.groupRegistrationId }).from(llhRegistrations).where(eq(llhRegistrations.id, id)).limit(1);
      return card?.member ? editMember(ctx.db, card.member, all, ctx.userId) : editCardOnly(ctx.db, id, all, ctx.userId);
    }),

  /** Group members who have no website login yet, or no network profile, to invite. Not yet invited come first. */
  invites: adminProcedure.input(z.object({ show: z.enum(['login', 'profile']), page: z.number().int().min(1).max(10000).default(1) })).query(async ({ ctx, input }) => {
    const t = admGroupRegistrations;
    const noProfile = sql`not exists (select 1 from network_profiles n where n.user_id = "adm_group_registrations"."user_id")`;
    const where = and(sql`${t.status}::text <> 'rejected'`, input.show === 'login' ? sql`${t.userId} is null` : noProfile);
    const invited = sql<boolean>`exists (select 1 from registration_events e where e.kind = 'group' and e.registration_id = ${col('group', 'id')} and e.action = ${'invite-' + input.show})`;
    const [items, total] = await Promise.all([
      ctx.db.select({ id: t.id, memberNo: t.memberNo, fullName: t.fullName, whatsappNumber: t.whatsappNumber, hasAccount: sql<boolean>`${t.userId} is not null`, invited }).from(t).where(where).orderBy(invited, t.memberNo).limit(PAGE_SIZE).offset((input.page - 1) * PAGE_SIZE),
      ctx.db.$count(t, where),
    ]);
    return { items, total, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
  }),

  /** A private note, or "a WhatsApp message was opened for this person". */
  log: adminProcedure
    .input(z.discriminatedUnion('action', [target.extend({ action: z.literal('note'), text: z.string().trim().min(1).max(500) }), target.extend({ action: z.literal('message') }), target.extend({ action: z.enum(['invite-login', 'invite-profile']) })]))
    .mutation(async ({ ctx, input }) => {
      const { table } = TABLES[input.kind];
      const [row] = await ctx.db.select({ id: table.id }).from(table).where(eq(table.id, input.id)).limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Registration not found' });
      await ctx.db.insert(registrationEvents).values({ kind: input.kind, registrationId: input.id, action: input.action, text: input.action === 'note' ? input.text : null, adminId: ctx.userId });
      return { ok: true };
    }),
});
