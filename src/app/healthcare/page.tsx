import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getUiVersion } from '@/lib/ui-version';
import { parseHcParams } from '@/components/v2/healthcare-data';
import { V2Healthcare } from '@/components/v2/v2-healthcare';

export const metadata: Metadata = {
  title: 'Hospitals, clinics & doctors in Abu Dhabi | Abu Dhabi Malayalees',
  description: 'Find doctors, compare hospitals and clinics, check insurance and request an appointment in Abu Dhabi.',
  alternates: { canonical: '/healthcare' },
};

export default async function HealthcarePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // v1 has no healthcare section: keep its existing behaviour (healthcare business category)
  if ((await getUiVersion()) !== 'v2') redirect('/business-directory?category=healthcare');
  return (
    <>
      <SiteHeader />
      <V2Healthcare parsed={parseHcParams(await searchParams)} />
      <SiteFooter />
    </>
  );
}
