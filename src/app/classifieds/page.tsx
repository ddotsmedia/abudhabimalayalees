import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { ClassifiedsBrowser } from '@/components/classifieds/classifieds-browser';
import { TrendingClassifieds } from '@/components/classifieds/trending-classifieds';

export const metadata: Metadata = {
  title: 'Classifieds | Abu Dhabi Malayalees',
  description: 'Buy, sell, and find services within the Abu Dhabi Malayalee community.',
};

export default function ClassifiedsPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="border-b border-border bg-card px-4 py-10 text-center sm:px-6">
          <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">
            Classifieds
          </h1>
          <p className="mt-2 text-text-secondary">
            Buy, sell, and find services within the Abu Dhabi Malayalee community.
          </p>
        </div>
        <TrendingClassifieds />
        <ClassifiedsBrowser />
      </main>
      <SiteFooter />
    </>
  );
}
