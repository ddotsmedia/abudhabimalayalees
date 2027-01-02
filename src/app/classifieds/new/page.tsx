import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { PostClassifiedForm } from '@/components/classifieds/post-classified-form';

export const metadata: Metadata = { title: 'Post a Classified | Abudhabi Malayalees' };

export default async function PostClassifiedPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const isRoom = (await searchParams).category === 'rooms';
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto w-full max-w-2xl">
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">{isRoom ? 'Post a room' : 'Post a Classified'}</h1>
          <p className="mt-1 text-text-secondary">
            Share something with the Abu Dhabi Malayalee community. Listings expire automatically after 30 days.
          </p>
          <p className="mt-1 mb-6 text-sm text-text-secondary">
            Have several items to list? <Link href="/classifieds/bulk" className="text-gold underline underline-offset-2">Bulk upload from a CSV or JSON file</Link>.
          </p>
          <PostClassifiedForm initialCategory={isRoom ? 'rooms' : 'for-sale'} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
