import Link from 'next/link';
import { pageMetadata } from '@/lib/page-metadata';
import { getServerCaller } from '@/lib/trpc/server';
import { StaticPage } from '@/components/static-page';
import { ClassifiedCard } from '@/components/classifieds/classified-card';
import { buttonVariants } from '@/components/ui/button';
import { ROOM_REFUSED, ROOM_RULES } from '@/lib/room-rules';

export const metadata = pageMetadata({
  title: 'Rooms for Rent in Abu Dhabi',
  description: 'Rooms for rent posted by Abudhabi Malayalees members. Each listing is checked by an admin before it appears.',
  path: '/rooms',
});
export const dynamic = 'force-dynamic';

export default async function RoomsPage() {
  const { items } = await (await getServerCaller()).classifieds.list({ category: 'rooms', page: 1 });
  return (
    <StaticPage title="Rooms for rent" intro="Posted by members. Each listing is checked by an admin before it appears.">
      <Link href="/classifieds/new?category=rooms" className={buttonVariants({ className: 'min-h-11' })}>Post a room</Link>
      {items.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-8 text-center text-text-secondary">No rooms listed now.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {items.map((c) => <ClassifiedCard key={c.id} item={c} />)}
          </div>
          <Link href="/classifieds?category=rooms" className="inline-flex min-h-11 items-center font-semibold text-gold underline">Search and filter rooms</Link>
        </>
      )}
      <section className="rounded-2xl border border-[#f2c14e] bg-[#fff8e1] p-5 text-[#4a3500]">
        <h2 className="font-heading text-lg font-semibold">Before you rent or post</h2>
        <p className="mt-1">Abu Dhabi fines overcrowded homes. A room can be listed only when:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">{ROOM_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
        <p className="mt-2">{ROOM_REFUSED}</p>
        <p className="mt-2">See the room and the tenancy contract before you pay anything.</p>
      </section>
    </StaticPage>
  );
}
