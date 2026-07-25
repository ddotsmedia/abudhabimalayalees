import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { PersonalityQuizFlow } from '@/components/profile/personality-quiz-flow';

export const metadata: Metadata = { title: 'Personality Quiz | Abu Dhabi Malayalees' };

export default function PersonalityQuizPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6 outline-none">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Personality Quiz</h1>
            <p className="mt-1 text-text-secondary">
              Discover your work style and values in 15 quick questions, then add the result to your profile.
            </p>
          </div>
          <PersonalityQuizFlow />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
