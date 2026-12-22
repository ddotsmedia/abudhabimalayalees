import type { Metadata } from 'next';
import { LoginForm } from '@/components/auth/login-form';
import { safeRedirect } from '@/lib/safe-redirect';
import { configuredSocialProviders } from '@/lib/social-providers';

// Audit F12 — utility page: noindex, self-canonical (not the homepage).
export const metadata: Metadata = {
  title: 'Sign in | Abu Dhabi Malayalees',
  robots: { index: false, follow: false },
  alternates: { canonical: '/login' },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ redirect?: string | string[] }> }) {
  const { redirect } = await searchParams;
  return <LoginForm providers={configuredSocialProviders()} redirectTo={safeRedirect(typeof redirect === 'string' ? redirect : null)} />;
}
