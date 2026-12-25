import Link from 'next/link';
import { AuthCard } from '@/components/auth/auth-card';

// Registration Phase 8.5 task 4 — lives inside the `(auth)` route group
// (URL stays `/unsubscribe`; route groups are purely organizational)
// specifically so it inherits that layout's centering/background/logo/
// theme-toggle for free, the same reason `/complete-profile` was moved
// *out* of this group in Phase 8.2 (it already had its own header and
// double-rendered one) — this page has no header of its own, so being
// inside the group is the correct fit, not the mistake that was.
export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const ok = status === 'ok';

  return (
    <AuthCard
      title={ok ? "You're unsubscribed" : 'Unsubscribe link invalid'}
      description={
        ok
          ? "You won't receive re-engagement emails from Abudhabi Malayalees anymore. You can turn them back on anytime from your profile."
          : 'This unsubscribe link is invalid or has expired.'
      }
    >
      <Link href="/" className="inline-flex min-h-11 items-center text-center text-sm text-gold-text hover:underline">
        Back to home
      </Link>
    </AuthCard>
  );
}
