import type { Metadata } from 'next';
import { StaticPage } from '@/components/static-page';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getUiVersion } from '@/lib/ui-version';
import { V2About } from '@/components/v2/v2-about';
import { SITE_INFO, infoOr } from '@/lib/site-info';

export const metadata: Metadata = {
  title: 'About Us | Abu Dhabi Malayalees',
  description: 'About Abu Dhabi Malayalees, a community directory for Malayalees in Abu Dhabi.',
  alternates: { canonical: '/about' },
};

export default async function AboutPage() {
  if ((await getUiVersion()) === 'v2') {
    return (
      <>
        <SiteHeader />
        <V2About />
        <SiteFooter />
      </>
    );
  }
  return (
    <StaticPage title="About Us" intro="A community directory for Malayalees in Abu Dhabi.">
      <p>
        Abu Dhabi Malayalees brings together doctors, jobs, businesses, events and news for the Malayalee
        community in Abu Dhabi, in one place.
      </p>
      <h2 className="font-heading text-xl font-semibold">Who runs this site</h2>
      <p>{infoOr(SITE_INFO.operatorName)}</p>
    </StaticPage>
  );
}
