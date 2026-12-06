import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getUiVersion } from '@/lib/ui-version';
import { V2Doctors } from '@/components/v2/v2-doctors';

export const metadata: Metadata = {
  title: 'Malayali doctors & clinics in Abu Dhabi | Abu Dhabi Malayalees',
  description: 'Find Malayali doctors and clinics in Abu Dhabi by specialty and area.',
  alternates: { canonical: '/healthcare' },
};

export default async function DoctorsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // v1 has no doctors page: keep its existing behaviour (healthcare directory)
  if ((await getUiVersion()) !== 'v2') redirect('/business-directory?category=healthcare');
  return (
    <>
      <SiteHeader />
      <V2Doctors searchParams={await searchParams} />
      <SiteFooter />
    </>
  );
}
