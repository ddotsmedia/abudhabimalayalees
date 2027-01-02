import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getServerCaller } from '@/lib/trpc/server';
import { PostEventForm } from '@/components/events/post-event-form';

export const metadata: Metadata = { title: 'Submit an Event | Abudhabi Malayalees' };

export default async function SubmitEventPage() {
  if (!(await auth.api.getSession({ headers: await headers() }))) redirect('/login?redirect=/events/new');
  const organisation = await (await getServerCaller()).organisations.mine();
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto w-full max-w-2xl">
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Submit an Event</h1>
          <p className="mt-1 mb-6 text-text-secondary">
            Share a community event. Submissions are reviewed by our team before they appear publicly.
          </p>
          <PostEventForm organisation={organisation?.status === 'approved' ? organisation.name : undefined} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
