import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ResetPasswordForm } from '@/components/auth/reset-password-form';

// Audit F12 — utility page: noindex, self-canonical (not the homepage).
export const metadata: Metadata = {
  title: 'Reset password | Abu Dhabi Malayalees',
  robots: { index: false, follow: false },
  alternates: { canonical: '/reset-password' },
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
