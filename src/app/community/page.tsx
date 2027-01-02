import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { FEED_KINDS } from '@/components/v2/community-data';
import { V2Community } from '@/components/v2/v2-community';

export const metadata = pageMetadata({
  title: 'Community',
  description: 'News, events, jobs, rooms and help from the Malayalee community in Abu Dhabi, with a calendar of community events and special days.',
  path: '/community',
});

export default async function CommunityPage({ searchParams }: { searchParams: Promise<{ month?: string | string[]; show?: string | string[] }> }) {
  const { month, show } = await searchParams;
  return (
    <>
      <SiteHeader />
      <V2Community month={typeof month === 'string' ? month : undefined} show={FEED_KINDS.find((k) => k === show)} />
      <SiteFooter />
    </>
  );
}
