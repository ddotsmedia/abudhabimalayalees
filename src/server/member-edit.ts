import { createHmac, timingSafeEqual } from 'node:crypto';
import { and, eq, getTableColumns, isNull, ne, or, sql } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';
import type { db as Db } from '@/server/db';
import { rejectionMessage } from '@/server/rejection';
import { admGroupRegistrations, llhRegistrations, registrationEvents } from '@/server/db/schema';

export type Changes = Partial<Record<'fullName' | 'whatsappNumber' | 'uaeLocation' | 'keralaLocation' | 'profession' | 'homeCountry' | 'homeState', string>>;
const LABELS = { fullName: 'Name', whatsappNumber: 'WhatsApp', uaeLocation: 'Lives in', keralaLocation: 'Home', homeCountry: 'Home country', homeState: 'Home state', profession: 'Job' } as const;

const sign = (id: string) => {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error('BETTER_AUTH_SECRET is not set');
  return createHmac('sha256', secret).update(`adm-edit:${id}`).digest('base64url');
};
/** Given only to the browser that made the registration, so that person can open and correct it later without an account. */
export const editToken = (id: string) => `${id}.${sign(id)}`;
export function readEditToken(token: string): string | null {
  const [id, signature] = token.split('.');
  if (!/^[0-9a-f-]{36}$/.test(id ?? '') || !signature) return null;
  const given = Buffer.from(signature);
  const wanted = Buffer.from(sign(id));
  return given.length === wanted.length && timingSafeEqual(given, wanted) ? id : null;
}

function changed(row: Record<string, unknown>, changes: Changes): Changes {
  return Object.fromEntries(Object.entries(changes).filter(([k, v]) => v && v !== row[k]));
}
const describe = (row: Record<string, unknown>, diff: Changes) => Object.entries(diff).map(([k, v]) => `${LABELS[k as keyof typeof LABELS]}: ${row[k]} → ${v}`).join('; ').slice(0, 500);
const phoneTaken = () => new TRPCError({ code: 'CONFLICT', message: 'This WhatsApp number is already registered.' });

/**
 * Changes a member's details, and the same details on their LLH card application. `adminId` is null when members do it themselves:
 * then a new name or WhatsApp number sends an approved registration back to the waiting list. A rejected one can be corrected only when
 * the member was told why; it then goes back to the waiting list too.
 */
export async function editMember(db: typeof Db, id: string, changes: Changes, adminId: string | null) {
  return db.transaction(async (tx) => {
    // The same lock the registration form takes, so a number cannot be taken twice at one moment.
    if (changes.whatsappNumber) await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'adm-member:' + changes.whatsappNumber}))`);
    const [row] = await tx.select().from(admGroupRegistrations).where(eq(admGroupRegistrations.id, id)).for('update');
    if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Registration not found' });
    const [{ told }] = await tx.select({ told: rejectionMessage('group') }).from(admGroupRegistrations).where(eq(admGroupRegistrations.id, id));
    if (!adminId && row.status === 'rejected' && !told) throw new TRPCError({ code: 'FORBIDDEN', message: 'Please contact us to change this registration.' });
    const diff = changed(row, changes);
    if (Object.keys(diff).length === 0) return { memberNo: row.memberNo, changed: false };
    const cards = await tx
      .select({ ...getTableColumns(llhRegistrations), told: rejectionMessage('llh') })
      .from(llhRegistrations)
      .where(or(eq(llhRegistrations.groupRegistrationId, id), and(isNull(llhRegistrations.groupRegistrationId), eq(llhRegistrations.whatsappNumber, row.whatsappNumber), sql`lower(${llhRegistrations.fullName}) = lower(${row.fullName})`)));
    if (diff.whatsappNumber) {
      const [member] = await tx.select({ id: admGroupRegistrations.id }).from(admGroupRegistrations).where(and(eq(admGroupRegistrations.whatsappNumber, diff.whatsappNumber), ne(admGroupRegistrations.id, id))).limit(1);
      const sameNumber = cards.length ? await tx.select({ id: llhRegistrations.id }).from(llhRegistrations).where(eq(llhRegistrations.whatsappNumber, diff.whatsappNumber)) : [];
      if (member || sameNumber.some((c) => !cards.some((own) => own.id === c.id))) throw phoneTaken();
    }

    const recheck = !adminId && !!(diff.fullName || diff.whatsappNumber || diff.homeCountry || diff.homeState);
    const status = (now: typeof row.status, note: string | null) => (!adminId && (now === 'rejected' ? note : recheck) ? ('pending' as const) : now);
    await tx.update(admGroupRegistrations).set({ ...diff, status: status(row.status, told) }).where(eq(admGroupRegistrations.id, id));
    await tx.insert(registrationEvents).values({ kind: 'group', registrationId: id, action: 'edited', text: describe(row, diff), adminId });

    for (const card of cards) {
      const onCard = changed(card, { ...diff, profession: undefined, homeCountry: undefined, homeState: undefined });
      if (Object.keys(onCard).length === 0) continue;
      await tx.update(llhRegistrations).set({ ...onCard, status: status(card.status, card.told), updatedAt: new Date() }).where(eq(llhRegistrations.id, card.id));
      await tx.insert(registrationEvents).values({ kind: 'llh', registrationId: card.id, action: 'edited', text: describe(card, onCard), adminId });
    }
    return { memberNo: row.memberNo, changed: true };
  });
}

/** An LLH application from before membership numbers: it has no member behind it, so only the application changes. Admins only. */
export async function editCardOnly(db: typeof Db, id: string, changes: Changes, adminId: string) {
  return db.transaction(async (tx) => {
    if (changes.whatsappNumber) await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'llh-card:' + changes.whatsappNumber}))`);
    const [row] = await tx.select().from(llhRegistrations).where(eq(llhRegistrations.id, id)).for('update');
    if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Registration not found' });
    const diff = changed(row, { ...changes, profession: undefined, homeCountry: undefined, homeState: undefined });
    if (Object.keys(diff).length === 0) return { changed: false };
    if (diff.whatsappNumber) {
      const [other] = await tx.select({ id: llhRegistrations.id }).from(llhRegistrations).where(and(eq(llhRegistrations.whatsappNumber, diff.whatsappNumber), ne(llhRegistrations.id, id))).limit(1);
      if (other) throw phoneTaken();
    }
    await tx.update(llhRegistrations).set({ ...diff, updatedAt: new Date() }).where(eq(llhRegistrations.id, id));
    await tx.insert(registrationEvents).values({ kind: 'llh', registrationId: id, action: 'edited', text: describe(row, diff), adminId });
    return { changed: true };
  });
}
