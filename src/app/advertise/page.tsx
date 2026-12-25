import Link from 'next/link';
import { pageMetadata } from '@/lib/page-metadata';
import { StaticPage } from '@/components/static-page';
import { SITE_INFO, infoOr } from '@/lib/site-info';

export const metadata = pageMetadata({
  title: 'Advertise',
  description: 'How to advertise your business to the Malayalee community in Abu Dhabi.',
  path: '/advertise',
  // Kept out of search until the advertising options are written.
  noindex: true,
});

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
