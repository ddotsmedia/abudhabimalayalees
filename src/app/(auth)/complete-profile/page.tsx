import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { auth } from '@/lib/auth';
import { AuthCard } from '@/components/auth/auth-card';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Complete your profile | Abu Dhabi Malayalees' };

// Redirect target for a brand-new OAuth sign-up (Better Auth's
// newUserCallbackURL — see src/components/auth/social-auth-buttons.tsx).
// The real form (role selection, personal/business directory profile) is
// Phase 2 — this is a minimal holding page so the redirect isn't a 404 in
// the meantime. See BLOCKERS.md #105.
export default async function CompleteProfilePage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect('/login');
  }

  return (
    <AuthCard title="You're almost in" description="Thanks for signing up — a few more details are coming soon.">
      <p className="text-sm text-text-secondary">
        We&apos;re still building out profile setup for new accounts. You can start exploring the community now and
        finish your profile once it&apos;s ready.
      </p>
      <Button render={<Link href="/" />} className="w-full bg-gold text-foreground hover:bg-gold/85">
        Continue to Abu Dhabi Malayalees
      </Button>
    </AuthCard>
  );
}
