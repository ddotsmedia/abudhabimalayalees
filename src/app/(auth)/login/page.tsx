import type { Metadata } from 'next';
import { LoginForm } from '@/components/auth/login-form';

// Audit F12 — utility page: noindex, self-canonical (not the homepage).
export const metadata: Metadata = {
  title: 'Sign in | Abu Dhabi Malayalees',
  robots: { index: false, follow: false },
  alternates: { canonical: '/login' },
};

export default function LoginPage() {
  return <LoginForm />;
}
