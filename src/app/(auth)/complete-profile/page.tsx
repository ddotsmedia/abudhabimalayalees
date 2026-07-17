import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { auth } from '@/lib/auth';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { CompleteProfileForm } from '@/components/profile/complete-profile-form';

export const metadata: Metadata = { title: 'Complete your profile | Abu Dhabi Malayalees' };

// Redirect target for a brand-new OAuth sign-up (Better Auth's
// newUserCallbackURL — see src/components/auth/social-auth-buttons.tsx).
// `user.role` can never be null (NOT NULL, defaults to 'member' — see
// src/server/db/schema/auth.ts), so this page doesn't gate on a role
// check the way the brief describes; it just requires a session, same as
// /profile, and can be revisited any time to keep filling the profile in
// rather than only working once right after signup. See BLOCKERS.md.
export default async function CompleteProfilePage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect('/login');
  }

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">You&apos;re almost in</h1>
            <p className="mt-1 text-text-secondary">
              A few more details help other members find and connect with you.
            </p>
          </div>
          <CompleteProfileForm />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
