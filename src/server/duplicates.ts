import { and, eq, ne, or, sql, type SQL } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';
import type { db as Db } from '@/server/db';
import { businesses } from '@/server/db/schema';

// The same number typed as 050…, +971 50… or 97150… must count as one.
export const lastNine = (v: string) => v.replace(/\D/g, '').slice(-9);

type Contact = { phone?: string | null; alternatePhone?: string | null; whatsapp?: string | null; email?: string | null };

/** One number or email = one business listing. Names may repeat. Rejected listings do not count, so people can send a corrected one. */
export async function assertNewBusinessContact(db: Pick<typeof Db, 'select' | 'execute'>, contact: Contact, excludeId?: string) {
  const numbers = [...new Set([contact.phone, contact.alternatePhone, contact.whatsapp].map((v) => lastNine(v ?? '')).filter((v) => v.length >= 8))];
  const email = contact.email?.trim().toLowerCase();
  if (!numbers.length && !email) return;
  // Two taps at the same moment must not make two listings.
  await db.execute(sql`select pg_advisory_xact_lock(hashtext('business-contact'))`);
  const taken = async (match: SQL | undefined) => {
    const [row] = await db
      .select({ id: businesses.id })
      .from(businesses)
      .where(and(match, ne(businesses.verificationStatus, 'rejected'), excludeId ? ne(businesses.id, excludeId) : undefined))
      .limit(1);
    return !!row;
  };
  const digits = (col: typeof businesses.phone | typeof businesses.whatsapp | typeof businesses.alternatePhone) => sql`right(regexp_replace(coalesce(${col}, ''), '[^0-9]', '', 'g'), 9)`;
  const columns = [businesses.phone, businesses.whatsapp, businesses.alternatePhone];
  if (numbers.length && (await taken(or(...numbers.flatMap((n) => columns.map((c) => eq(digits(c), n))))))) {
    throw new TRPCError({ code: 'CONFLICT', message: 'This phone or WhatsApp number is already used by a listed business. Please contact us if it is yours.' });
  }
  if (email && (await taken(sql`lower(${businesses.email}) = ${email}`))) {
    throw new TRPCError({ code: 'CONFLICT', message: 'This email is already used by a listed business. Please contact us if it is yours.' });
  }
}
