import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getServerCaller } from '@/lib/trpc/server';
import { getInfoCategory, isInfoCategory } from '@/lib/info-categories';
import { pageMetadata } from '@/lib/page-metadata';
import { InfoCard } from '@/components/info/info-card';
import { InfoDisclaimer } from '@/components/info/info-disclaimer';

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params;
  const info = isInfoCategory(category) ? getInfoCategory(category) : null;
  if (!info) return { title: 'Info Hub | Abudhabi Malayalees' };
  const { items } = await (await getServerCaller()).info.list({ category: info.slug, limit: 1 });
  return pageMetadata({
    title: `${info.label} in Abu Dhabi: Guides`,
    description: `${info.label}: practical guides for Malayalees in Abu Dhabi, each with its source and the date it was last checked.`,
    path: `/info/${info.slug}`,
    noindex: items.length === 0,
  });
}

export default async function InfoCategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ cursor?: string }>;
}) {
  const { category } = await params;
  if (!isInfoCategory(category)) notFound();
  const info = getInfoCategory(category);
  if (!info) notFound();

  const { cursor } = await searchParams;
  const caller = await getServerCaller();
  const page = await caller.info.list({ category, limit: 24, cursor: cursor || undefined });

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
          <Link href="/info" className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">
            &larr; Info Hub
          </Link>
          <h1 className="mt-4 font-heading text-2xl font-semibold text-foreground sm:text-3xl">{info.label}</h1>

          <div className="mt-6">
            <InfoDisclaimer />
          </div>

          <h2 className="sr-only">Guides</h2>
          <div className="mt-6 flex flex-col gap-3">
            {page.items.length === 0 && <p className="text-sm text-text-secondary">No guides here yet.</p>}
            {page.items.map((item) => (
              <InfoCard key={item.id} item={item} />
            ))}
          </div>

          {page.nextCursor && (
            <Link
              href={`/info/${category}?cursor=${encodeURIComponent(page.nextCursor)}`}
              className="mt-6 inline-flex text-sm font-medium text-gold hover:underline"
            >
              Older guides &rarr;
            </Link>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
