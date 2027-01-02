import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { parseHcParams } from '@/components/v2/healthcare-data';
import { V2Healthcare } from '@/components/v2/v2-healthcare';

export const metadata = pageMetadata({
  title: 'Hospitals, Clinics & Doctors in Abu Dhabi',
  description: 'Find doctors, compare hospitals and clinics, check insurance and request an appointment in Abu Dhabi.',
  path: '/healthcare',
});

export default async function HealthcarePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // v1 has no healthcare section: keep its existing behaviour (healthcare business category)
  return (
    <>
      <SiteHeader />
      <V2Healthcare parsed={parseHcParams(await searchParams)} />
      <SiteFooter />
    </>
  );
}
