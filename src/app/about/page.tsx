import { pageMetadata } from '@/lib/page-metadata';
import { StaticPage } from '@/components/static-page';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getUiVersion } from '@/lib/ui-version';
import { V2About } from '@/components/v2/v2-about';
import { SITE_INFO, infoOr } from '@/lib/site-info';

export const metadata = pageMetadata({
  title: 'About Us',
  description: 'Abu Dhabi Malayalees is a free community website for Malayalees in Abu Dhabi. What we do, how to join, and answers to common questions.',
  path: '/about',
});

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
        Abu Dhabi Malayalees brings together jobs, businesses, events and news for the Malayalee
        community in Abu Dhabi, in one place.
      </p>
      <h2 className="font-heading text-xl font-semibold">Who runs this site</h2>
      <p>{infoOr(SITE_INFO.operatorName)}</p>
    </StaticPage>
  );
}
