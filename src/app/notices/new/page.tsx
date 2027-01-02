import { headers } from 'next/headers';
import Link from 'next/link';
import { auth } from '@/lib/auth';
import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { NOTICE_KINDS } from '@/lib/notice-kinds';
import { NoticeForm } from '@/components/community/notice-form';

export const metadata = pageMetadata({ title: 'Send a Notice', description: 'Send an announcement, condolence or lost and found notice to the community.', path: '/notices/new', noindex: true });

const BUTTON = 'inline-flex min-h-12 items-center justify-center rounded-xl px-5 font-semibold';

export default async function NewNoticePage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type: asked } = await searchParams;
  const type = NOTICE_KINDS.find((k) => k.slug === asked)?.slug;
  const session = await auth.api.getSession({ headers: await headers() });
  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-background text-foreground">
        <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
          <Link href="/notices" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1f4fd8] underline">All notices</Link>
          <h1 className="font-heading text-3xl font-bold sm:text-4xl">Send a notice</h1>
          <p className="mt-2 text-text-secondary">Our team checks it first. Then it is shown without your name.</p>
          <div className="mt-6">
            {session ? <NoticeForm initialKind={type} /> : (
              <div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
                <p className="text-lg">Please log in or create a free account first.</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link href="/login?redirect=/notices/new" className={`${BUTTON} bg-[#1f4fd8] text-white hover:bg-[#1a43b8]`}>Log in</Link>
                  <Link href="/register" className={`${BUTTON} border border-border`}>Create an account</Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
