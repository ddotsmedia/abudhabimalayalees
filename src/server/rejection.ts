import { eq, inArray, sql } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { admGroupRegistrations, llhRegistrations, members } from '@/server/db/schema';
import { sendNotification } from '@/lib/notifications';

type Kind = 'group' | 'llh';

/** The note a rejected member may read. Null when not rejected, or when the admin chose not to tell. Never the private reason. */
export function rejectionMessage(k: Kind) {
  const t = sql.raw(k === 'group' ? 'adm_group_registrations' : 'llh_registrations');
  return sql<string | null>`(case when ${t}.status::text = 'rejected' then (select e.text from registration_events e where e.kind = ${k} and e.registration_id = ${t}.id and e.action = 'told' and e.created_at >= (select max(r.created_at) from registration_events r where r.kind = ${k} and r.registration_id = ${t}.id and r.action = 'rejected') order by e.created_at desc limit 1) end)`;
}

/** A notification on the website for those who have an account. The others get it on WhatsApp, sent by the admin. */
export async function notifyRejected(db: typeof Db, k: Kind, ids: string[], message: string) {
  const people =
    k === 'group'
      ? await db.select({ memberId: members.id }).from(admGroupRegistrations).innerJoin(members, eq(members.userId, admGroupRegistrations.userId)).where(inArray(admGroupRegistrations.id, ids))
      : await db.select({ memberId: members.id }).from(llhRegistrations).innerJoin(admGroupRegistrations, eq(admGroupRegistrations.id, llhRegistrations.groupRegistrationId)).innerJoin(members, eq(members.userId, admGroupRegistrations.userId)).where(inArray(llhRegistrations.id, ids));
  for (const { memberId } of people) {
    // The rejection is saved already. A failed notification must not make it look unsaved: the note is in the profile too.
    await sendNotification(db, { memberId, type: 'message', title: k === 'group' ? 'Your membership registration was not approved' : 'Your LLH card application was not approved', content: message, link: '/profile' }).catch((err) => console.error('Rejection notice failed:', err instanceof Error ? err.message : 'unknown error'));
  }
}
