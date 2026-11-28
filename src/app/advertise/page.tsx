import Link from 'next/link';
import type { Metadata } from 'next';
import { StaticPage } from '@/components/static-page';
import { SITE_INFO, infoOr } from '@/lib/site-info';

export const metadata: Metadata = {
  title: 'Advertise | Abu Dhabi Malayalees',
  description: 'Advertising options on Abu Dhabi Malayalees.',
  alternates: { canonical: '/advertise' },
};

export default function AdvertisePage() {
  return (
    <StaticPage title="Advertise" intro="Reach the Malayalee community in Abu Dhabi.">
      <p>{infoOr(SITE_INFO.advertisingOptions)}</p>
      <p>
        To enquire, use the <Link href="/contact" className="underline text-gold">contact page</Link>.
        Sponsored placements are labelled as such.
      </p>
    </StaticPage>
  );
}
