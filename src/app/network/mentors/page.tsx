import Link from 'next/link';
import { listNetwork, myConnections, NETWORK_PAGE_SIZE } from '@/lib/network';
import { pageMetadata } from '@/lib/page-metadata';
import { Avatar } from '@/components/network/bits';
import { ConnectBox } from '@/components/network/actions';
import { Pager } from '@/components/ui/pager';
import { requireMember } from '../member';
import { NetworkShell } from '../shell';

export const metadata = pageMetadata({ title: 'Mentors', description: 'Professional Network members who offer mentoring.', path: '/network/mentors', noindex: true });

export default async function MentorsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Math.min(1000, Math.max(1, Math.floor(Number((await searchParams).page)) || 1));
  const { me, mine, writes } = await requireMember();
  const [found, links] = await Promise.all([
    listNetwork({ q: '', page, area: [], industry: [], help: ['helpMentoring'], experience: [], language: [], district: [], status: [], viewer: me }),
    myConnections(me),
  ]);
  return (
    <NetworkShell tab="Mentors" title="Mentors" intro="Members who offer mentoring, free. Tick “Mentoring” in My profile to be listed here.">
      {found.rows.length === 0 && <p className="mt-4 rounded-2xl border border-[#e4e8f1] p-8 text-center font-semibold">No mentors yet.</p>}
      <ul className="mt-4 flex flex-col gap-3">
        {found.rows.map((r) => {
          const link = links.find((l) => l.profile.id === r.id);
          return (
            <li key={r.id} data-testid="mentor" className="flex flex-col gap-3 rounded-2xl border border-[#e4e8f1] p-4">
              <div className="flex items-center gap-3">
                <Avatar image={r.image} name={r.displayName} size="size-16 shrink-0 text-2xl" />
                <div className="min-w-0">
                  <Link href={`/network/${r.id}`} className="inline-flex min-h-11 items-center font-bold break-words underline">{r.displayName}</Link>
                  <p className="text-sm break-words text-[#475569]">{r.jobTitle} · {r.industry} · {r.experience}</p>
                </div>
              </div>
              {writes && r.id !== mine?.id && <div><ConnectBox profileId={r.id} name={r.displayName} guidance link={link ? { id: link.id, status: link.status, sent: link.sent, whatsapp: link.whatsapp, hasCv: link.hasCv } : null} /></div>}
            </li>
          );
        })}
      </ul>
      <Pager page={page} totalPages={Math.ceil(found.total / NETWORK_PAGE_SIZE)} href="/network/mentors?" />
    </NetworkShell>
  );
}
