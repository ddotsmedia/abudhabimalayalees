import { headers } from 'next/headers';
import Link from 'next/link';
import { auth } from '@/lib/auth';
import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { AskForm } from '@/components/community/ask-form';

export const metadata = pageMetadata({ title: 'Ask a Question', description: 'Ask the Malayalee community in Abu Dhabi a question, in Malayalam or English.', path: '/ask/new', noindex: true });

const BUTTON = 'inline-flex min-h-12 items-center justify-center rounded-xl px-5 font-semibold';

export default async function NewQuestionPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-background text-foreground">
        <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
          <Link href="/ask" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1f4fd8] underline">All questions</Link>
          <p lang="ml" className="mt-2 font-semibold text-[#7a5200]">നിങ്ങളുടെ ചോദ്യം എഴുതൂ</p>
          <h1 className="font-heading text-3xl font-bold sm:text-4xl">Ask a question</h1>
          <p className="mt-2 text-text-secondary">Our team checks it first. Then it is shown without your name, and you get a notification when somebody answers.</p>
          <div className="mt-6">
            {session ? <AskForm /> : (
              <div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
                <p className="text-lg">Please log in or create a free account first, so we can tell you when there is an answer.</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link href="/login?redirect=/ask/new" className={`${BUTTON} bg-[#1f4fd8] text-white hover:bg-[#1a43b8]`}>Log in</Link>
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
