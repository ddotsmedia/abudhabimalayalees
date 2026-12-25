import { pageMetadata } from '@/lib/page-metadata';
import { getServerCaller } from '@/lib/trpc/server';
import { StaticPage } from '@/components/static-page';
import Link from 'next/link';
import { Actions, CallLink, OfficialLink } from '@/components/community/official-parts';

export const metadata = pageMetadata({
  title: 'Member Offers',
  description: 'Discounts from local businesses for Abudhabi Malayalees members. Free for members and for businesses.',
  path: '/offers',
});
export const dynamic = 'force-dynamic';

const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export default async function OffersPage() {
  const offers = await (await getServerCaller()).offers.list();
  return (
    <StaticPage title="Member offers" intro="Discounts from local businesses for Abudhabi Malayalees members.">
      <div className="flex flex-col gap-3 rounded-2xl border border-[#f2c14e] bg-[#fff8e1] p-5 text-[#4a3500]">
        <p>To use an offer, show your digital membership card at the shop.</p>
        <Link href="/my-card" className="inline-flex min-h-11 items-center self-start font-semibold underline">Open my card</Link>
      </div>
      {offers.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-8 text-center text-text-secondary">No offers yet. New offers will appear here.</p>
      ) : (
        <ul className="space-y-4">
          {offers.map((o) => (
            <li key={o.id} className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5 sm:p-6">
              <h2 className="font-heading text-xl font-semibold">{o.offer}</h2>
              <p className="font-medium">{o.businessName}, {o.area}</p>
              {o.details && <p className="whitespace-pre-line text-text-secondary">{o.details}</p>}
              {o.validUntil && <p className="text-sm text-text-secondary">Valid until {day(o.validUntil)}</p>}
              <Actions>
                {o.phone && <CallLink number={o.phone} />}
                {o.website && <OfficialLink href={o.website}>Website</OfficialLink>}
              </Actions>
            </li>
          ))}
        </ul>
      )}
      <p className="text-text-secondary">
        Do you own a business? Adding an offer is free. <Link href="/partners" className="font-semibold text-gold underline">Become a discount partner</Link>. The business is responsible for its offer.
      </p>
    </StaticPage>
  );
}
