import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { auth } from '@/lib/auth';
import { canBrowse, myBlocks, myConnections, myNetworkProfile } from '@/lib/network';
import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { Avatar, NetworkTabs } from '@/components/network/bits';
import { ConnectBox, UnblockButton } from '@/components/network/actions';

export const metadata = pageMetadata({ title: 'My connections', description: 'Your Professional Network connect requests.', path: '/network/connections', noindex: true });

export default async function ConnectionsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect('/login?redirect=/network/connections');
  const mine = await myNetworkProfile(session.user.id);
  if (!canBrowse(mine, false)) redirect('/network');
  const [all, blocked] = await Promise.all([myConnections(session.user.id), myBlocks(session.user.id)]);
  const groups = [
    ['Requests for you', all.filter((l) => !l.sent && l.status === 'pending')],
    ['Connected', all.filter((l) => l.status === 'accepted')],
    ['Sent by you', all.filter((l) => l.sent && l.status !== 'accepted')],
    ['Declined by you', all.filter((l) => !l.sent && l.status === 'declined')],
  ] as const;
  const waiting = groups[0][1].length;
  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-white text-[#0f172a]">
        <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
          <NetworkTabs current="My connections" waiting={waiting} />
          <h1 className="mt-4 font-heading text-3xl font-bold">My connections</h1>
          {!mine?.whatsapp && <p className="mt-3 rounded-xl bg-[#fdf3cf] p-4">Add your WhatsApp number in <Link href="/network/profile" className="font-semibold underline">My profile</Link> so your connections can reach you.</p>}
          {all.length === 0 && <p className="mt-4 rounded-2xl border border-[#e4e8f1] p-8 text-center">No requests yet. Open a member&apos;s profile and tap Connect.</p>}
          {groups.map(([title, rows]) => rows.length > 0 && (
            <section key={title} className="mt-6">
              <h2 className="text-lg font-bold">{title}</h2>
              <ul className="mt-2 flex flex-col gap-3">
                {rows.map((l) => (
                  <li key={l.id} data-testid="connection" className="flex flex-col gap-3 rounded-2xl border border-[#e4e8f1] p-4">
                    <div className="flex items-center gap-3">
                      <Avatar image={l.profile.image} name={l.profile.displayName} size="size-16 shrink-0 text-2xl" />
                      <div className="min-w-0">
                        <Link href={`/network/${l.profile.id}`} className="inline-flex min-h-11 items-center font-bold break-words underline">{l.profile.displayName}</Link>
                        <p className="text-sm break-words text-[#475569]">{l.profile.jobTitle} · {l.profile.area}</p>
                        {l.purpose === 'guidance' && <p className="text-sm font-semibold text-[#0f766e]">{l.sent ? 'You asked for guidance' : 'Asks for your guidance'}</p>}
                      </div>
                    </div>
                    <ConnectBox profileId={l.profile.id} name={l.profile.displayName} link={{ id: l.id, status: l.status, sent: l.sent, whatsapp: l.whatsapp, hasCv: l.hasCv }} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {blocked.length > 0 && (
            <section className="mt-8">
              <h2 className="text-lg font-bold">Blocked by you</h2>
              <ul className="mt-2 flex flex-col gap-2">
                {blocked.map((b) => <li key={b.userId} className="flex items-center justify-between gap-3 rounded-2xl border border-[#e4e8f1] p-3"><span className="font-semibold break-words">{b.name}</span><UnblockButton userId={b.userId} name={b.name} /></li>)}
              </ul>
            </section>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
