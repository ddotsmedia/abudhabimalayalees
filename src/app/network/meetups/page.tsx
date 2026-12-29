import Link from 'next/link';
import { meetups } from '@/lib/network';
import { pageMetadata } from '@/lib/page-metadata';
import { RsvpButton } from '@/components/network/actions';
import { requireMember } from '../member';
import { NetworkShell } from '../shell';

export const metadata = pageMetadata({ title: 'Professional meetups', description: 'Coming professional networking events.', path: '/network/meetups', noindex: true });

const day = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dubai' });

export default async function MeetupsPage() {
  const { me, writes } = await requireMember();
  const rows = await meetups(me);
  return (
    <NetworkShell tab="Meetups" title="Professional meetups" intro="Networking events from the Events page. To add one, post an event and choose “Professional networking”.">
      <Link href="/events/new" className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-[#cbd5e1] px-4 text-sm font-semibold">Post a meetup</Link>
      {rows.length === 0 && <p className="mt-4 rounded-2xl border border-[#e4e8f1] p-8 text-center font-semibold">No meetups coming yet.</p>}
      <ul className="mt-4 flex flex-col gap-3">
        {rows.map((e) => (
          <li key={e.id} data-testid="meetup" className="rounded-2xl border border-[#e4e8f1] p-4">
            <h2 className="text-lg font-bold break-words"><Link href={`/events/${e.id}`} className="underline">{e.title}</Link></h2>
            <p className="text-sm text-[#475569]">{[day.format(e.startDate), e.venue, e.city].filter(Boolean).join(' · ')}</p>
            <p className="mt-1 text-sm font-semibold">{e.going} {e.going === 1 ? 'member is' : 'members are'} going</p>
            {writes && <div className="mt-2"><RsvpButton id={e.id} going={e.me} /></div>}
          </li>
        ))}
      </ul>
    </NetworkShell>
  );
}
