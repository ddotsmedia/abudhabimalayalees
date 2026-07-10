import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { PostClassifiedForm } from '@/components/classifieds/post-classified-form';

export const metadata: Metadata = { title: 'Post a Classified | Abu Dhabi Malayalees' };

export default function PostClassifiedPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto w-full max-w-2xl">
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Post a Classified</h1>
          <p className="mt-1 mb-6 text-text-secondary">
            Share something with the Abu Dhabi Malayalee community. Listings expire automatically after 30 days.
          </p>
          <PostClassifiedForm />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
