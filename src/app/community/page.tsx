import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { V2Community } from '@/components/v2/v2-community';

export const metadata = pageMetadata({
  title: 'Community',
  description: 'Latest news, jobs, guides and events from the Malayalee community in Abu Dhabi.',
  path: '/community',
});

// Part of the v2 design. Until v2 is switched on, visitors go to the About page.
export default async function CommunityPage({ searchParams }: { searchParams: Promise<{ month?: string | string[] }> }) {
  const { month } = await searchParams;
  return (
    <>
      <SiteHeader />
      <V2Community month={typeof month === 'string' ? month : undefined} />
      <SiteFooter />
    </>
  );
}
