import Link from 'next/link';
import { helpBoard } from '@/lib/network';
import { pageMetadata } from '@/lib/page-metadata';
import { RemovePostButton, WriteBox } from '@/components/network/actions';
import { requireMember } from '../member';
import { NetworkShell } from '../shell';

export const metadata = pageMetadata({ title: 'Help board', description: 'Ask other Professional Network members for help.', path: '/network/help', noindex: true });

const state = (status: string, note: string | null) => (status === 'pending' ? 'Waiting for our check' : status === 'rejected' ? `Not approved${note ? `: ${note}` : ''}` : '');

export default async function HelpBoardPage() {
  const { me, writes } = await requireMember();
  const asks = await helpBoard(me);
  const line = (p: (typeof asks)[number]['replies'][number]) => (
    <>
      <p className="text-sm text-[#475569]"><Link href={`/network/${p.profileId}`} className="font-semibold underline">{p.name}</Link>, {p.job}</p>
      <p className="mt-1 break-words whitespace-pre-line">{p.text}</p>
      {state(p.status, p.note) && <p className="mt-1 text-sm font-semibold text-[#8a4b00]">{state(p.status, p.note)}</p>}
      {p.mine && <RemovePostButton id={p.id} />}
    </>
  );
  return (
    <NetworkShell tab="Help board" title="Help board" intro="Ask for help, or answer someone. Our team checks every post before others see it.">
      {writes ? <div className="mt-4"><WriteBox kind="ask" label="What help do you need?" open /></div> : <p className="mt-4">Your profile must be approved and shown before you can write here.</p>}
      {asks.length === 0 && <p className="mt-6 rounded-2xl border border-[#e4e8f1] p-8 text-center font-semibold">No requests yet.</p>}
      <ul className="mt-6 flex flex-col gap-4">
        {asks.map((a) => (
          <li key={a.id} data-testid="help-post" className="rounded-2xl border border-[#e4e8f1] p-4">
            {line(a)}
            {a.replies.length > 0 && <ul className="mt-3 flex flex-col gap-3 border-l-4 border-[#e3f4ef] pl-3">{a.replies.map((r) => <li key={r.id}>{line(r)}</li>)}</ul>}
            {writes && !a.mine && a.status === 'approved' && <div className="mt-3"><WriteBox kind="reply" id={a.id} label="Answer" /></div>}
          </li>
        ))}
      </ul>
    </NetworkShell>
  );
}
