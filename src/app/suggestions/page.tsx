import { headers } from 'next/headers';
import Link from 'next/link';
import { auth } from '@/lib/auth';
import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { SuggestionForm } from '@/components/community/suggestion-form';

export const metadata = pageMetadata({ title: 'Suggestions and Feedback', description: 'Suggest improvements for the Abudhabi Malayalees website, WhatsApp group, Facebook group and social media.', path: '/suggestions' });

const BUTTON = 'inline-flex min-h-12 items-center justify-center rounded-xl px-5 font-semibold';

export default async function SuggestionsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1 bg-background text-foreground">
        <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
          <h1 className="font-heading text-3xl font-bold sm:text-4xl">Suggestions and feedback</h1>
          <p className="mt-2 text-text-secondary">Tell us what to add or change on our website, WhatsApp group, Facebook group or other social media. Only our admin team can read it.</p>
          <div className="mt-6">
            {session ? <SuggestionForm /> : (
              <div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
                <p className="text-lg">Please log in or create a free account first.</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link href="/login?redirect=/suggestions" className={`${BUTTON} bg-[#1f4fd8] text-white hover:bg-[#1a43b8]`}>Log in</Link>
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
