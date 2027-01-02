import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getBusinessProfile } from '@/components/v2/directory-data';
import { QrPoster } from '@/components/business-directory/qr-poster';
import { pageMetadata } from '@/lib/page-metadata';
import { getSiteUrl } from '@/lib/metadata';

export const metadata = pageMetadata({ title: 'QR Poster', description: 'A poster that opens this business page.', path: '/business-directory', noindex: true });

export default async function PosterPage({ params }: { params: Promise<{ id: string }> }) {
  const data = await getBusinessProfile((await params).id);
  if (!data) notFound();
  const { id, name } = data.b;
  return (
    <main id="main-content" className="flex flex-1 flex-col items-center gap-4 bg-background px-4 py-8">
      <Link href={`/business-directory/${id}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1f4fd8] underline">Back to the business page</Link>
      <QrPoster name={name} url={`${getSiteUrl()}/business-directory/${id}`} />
    </main>
  );
}
