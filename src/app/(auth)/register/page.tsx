import type { Metadata } from 'next';
import { RegisterForm } from '@/components/auth/register-form';

// Audit F12 — utility page: noindex, self-canonical (not the homepage).
export const metadata: Metadata = {
  title: 'Register | Abu Dhabi Malayalees',
  robots: { index: false, follow: false },
  alternates: { canonical: '/register' },
};

export default function RegisterPage() {
  return <RegisterForm />;
}
