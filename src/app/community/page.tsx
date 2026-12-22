import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { V2Community } from '@/components/v2/v2-community';
import { getUiVersion } from '@/lib/ui-version';

export const metadata: Metadata = {
  title: 'Community | Abu Dhabi Malayalees',
  description: 'Latest news, jobs, guides and events from the Malayalee community in Abu Dhabi.',
  alternates: { canonical: '/community' },
};

// Part of the v2 design. Until v2 is switched on, visitors go to the About page.
export default async function CommunityPage({ searchParams }: { searchParams: Promise<{ month?: string | string[] }> }) {
  if ((await getUiVersion()) !== 'v2') redirect('/about');
  const { month } = await searchParams;
  return (
    <>
      <SiteHeader />
      <V2Community month={typeof month === 'string' ? month : undefined} />
      <SiteFooter />
    </>
  );
}
