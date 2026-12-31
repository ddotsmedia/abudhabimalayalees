import { workStatus } from '@/lib/work-status';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { and, eq } from 'drizzle-orm';
import { BadgeCheck, MapPin } from 'lucide-react';
import { auth } from '@/lib/auth';
import { db } from '@/server/db';
import { networkProfiles, networkSaves, networkViews, user } from '@/server/db/schema';
import { approvedMembers, blockedWith, canBrowse, isListed, recommendationsFor, myConnections, myNetworkProfile, publicProfile } from '@/lib/network';
import { coverOf, NETWORK_HELP } from '@/lib/network-options';
import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { Avatar, NetworkTabs, skillList } from '@/components/network/bits';
import { NetworkRemove } from '@/components/network/admin-remove';
import { BlockButton, ConnectBox, RemovePostButton, ReportButton, SaveButton, WriteBox } from '@/components/network/actions';

export const metadata = pageMetadata({ title: 'Member profile', description: 'A Professional Network member.', path: '/network', noindex: true });

export default async function MemberPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect('/network');
  const me = session.user.id;
  const mine = await myNetworkProfile(me);
  if (!canBrowse(mine, session.user.role === 'admin')) redirect('/network');
  const [row] = await db.select({ p: networkProfiles, image: user.image }).from(networkProfiles).innerJoin(user, eq(user.id, networkProfiles.userId)).where(eq(networkProfiles.id, id)).limit(1);
  if (!row || !isListed(row.p)) notFound();
  const own = row.p.userId === me;
  if (!own && (await blockedWith(me)).includes(row.p.userId)) notFound();
  // A count of members only, shown to the profile's owner. Who looked is never shown.
  if (!own && mine) await db.insert(networkViews).values({ profileId: id, viewerId: me }).onConflictDoNothing();
  const r = publicProfile(row.p, row.image, (await approvedMembers([row.p.userId])).has(row.p.userId));
  const [[kept], links, praise] = await Promise.all([
    db.select().from(networkSaves).where(and(eq(networkSaves.userId, me), eq(networkSaves.profileId, id))),
    myConnections(me),
    recommendationsFor(id, me),
  ]);
  const link = links.find((l) => l.profile.id === id) ?? null;
  const facts = [['Industry', r.industry], ['Experience', r.experience], ['Languages', r.languages.join(', ')], ['Kerala district', r.district]].filter(([, v]) => v);
  const section = (title: string, text: string) => text && (
    <section className="mt-6"><h2 className="text-lg font-bold">{title}</h2><p className="mt-1 break-words whitespace-pre-line text-[#334155]">{text}</p></section>
  );
  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-white text-[#0f172a]">
        <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
          <NetworkTabs current="Members" />
          <article className="mt-4 overflow-hidden rounded-2xl border border-[#e4e8f1]">
            <div aria-hidden="true" className="h-28" style={{ background: coverOf(r.industry) }} />
            <div className="px-4 pb-6 sm:px-6">
              <div className="-mt-16"><Avatar image={r.image} name={r.displayName} size="size-32 text-5xl" /></div>
              <h1 className="mt-2 font-heading text-3xl font-bold break-words">{r.displayName}</h1>
              <p className="text-lg break-words">{r.jobTitle}</p>
              {r.member && <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-[#0b6b3a]"><BadgeCheck className="size-4" aria-hidden="true" /> Registered member</p>}
              <p className="flex items-center gap-1 text-[#475569]"><MapPin className="size-4" aria-hidden="true" /> {r.area}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {r.workStatus && r.workStatus !== 'looking' && <span className="rounded-full bg-[#f1f5f9] px-3 py-1 text-xs font-semibold text-[#334155]">{workStatus(r.workStatus)?.label}</span>}
                {r.lookingForWork && <span className="rounded-full bg-[#e3f5ea] px-3 py-1 text-xs font-semibold text-[#0b6b3a]">Open to work</span>}
                {r.hiring && <span className="rounded-full bg-[#e6eeff] px-3 py-1 text-xs font-semibold text-[#1f4fd8]">Hiring</span>}
                {NETWORK_HELP.filter((h) => r[h.key]).map((h) => <span key={h.key} className={`rounded-full px-3 py-1 text-xs font-semibold ${h.tint}`}>{h.label}</span>)}
              </div>
              {!own && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {mine && <ConnectBox profileId={r.id} name={r.displayName} link={link && { id: link.id, status: link.status, sent: link.sent, whatsapp: link.whatsapp, hasCv: link.hasCv }} />}
                  <SaveButton id={r.id} saved={!!kept} name={r.displayName} />
                </div>
              )}
              {section('About me', r.about)}
              {section('Work history', r.work)}
              {section('Education', r.education)}
              {r.skills && (
                <section className="mt-6"><h2 className="text-lg font-bold">Skills</h2>
                  <div className="mt-2 flex flex-wrap gap-1.5">{skillList(r.skills).map((t, i) => <span key={i} className="rounded-md bg-[#f1f5f9] px-2.5 py-1 text-sm break-all">{t}</span>)}</div>
                </section>
              )}
              <dl className="mt-6 grid gap-3 sm:grid-cols-2">{facts.map(([k, v]) => <div key={k}><dt className="text-sm text-[#475569]">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
              {(praise.length > 0 || (link?.status === 'accepted' && mine && isListed(mine))) && (
                <section className="mt-6">
                  <h2 className="text-lg font-bold">Recommendations</h2>
                  <ul className="mt-2 flex flex-col gap-3">
                    {praise.map((p) => (
                      <li key={p.id} data-testid="recommendation" className="rounded-xl bg-[#f1f5f9] p-3">
                        <p className="break-words whitespace-pre-line">{p.text}</p>
                        <p className="mt-1 text-sm text-[#475569]"><Link href={`/network/${p.from}`} className="underline">{p.name}</Link>, {p.job}</p>
                        {p.status !== 'approved' && <p className="text-sm font-semibold text-[#8a4b00]">{p.status === 'pending' ? 'Waiting for our check' : `Not approved${p.note ? `: ${p.note}` : ''}`}</p>}
                        {(p.mine || own) && <RemovePostButton id={p.id} />}
                      </li>
                    ))}
                  </ul>
                  {link?.status === 'accepted' && mine && isListed(mine) && <div className="mt-2"><WriteBox kind="recommend" id={r.id} label="Write a recommendation" /></div>}
                </section>
              )}
              {!own && <div className="mt-6 flex flex-wrap gap-x-5 border-t border-[#e4e8f1] pt-3">{mine && <BlockButton id={r.id} name={r.displayName} />}<ReportButton id={r.id} /></div>}
            </div>
          </article>
          {session.user.role === 'admin' && !own && <div className="mt-4"><NetworkRemove id={r.id} name={r.displayName} /></div>}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
