import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { PostJobForm } from '@/components/jobs/post-job-form';

export const metadata: Metadata = { title: 'Post a Job | Abudhabi Malayalees' };

export default async function PostJobPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto w-full max-w-2xl">
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Post a Job</h1>
          <p className="mt-1 mb-6 text-text-secondary">Share an opening with the Abu Dhabi Malayalee community.</p>
          <PostJobForm isAdmin={session?.user?.role === 'admin'} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
