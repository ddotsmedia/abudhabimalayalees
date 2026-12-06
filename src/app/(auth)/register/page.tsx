import type { Metadata } from 'next';
import { RegisterForm } from '@/components/auth/register-form';
import { getSetting } from '@/lib/settings';

// Audit F12 — utility page: noindex, self-canonical (not the homepage).
export const metadata: Metadata = {
  title: 'Register | Abu Dhabi Malayalees',
  robots: { index: false, follow: false },
  alternates: { canonical: '/register' },
};

export default async function RegisterPage() {
  const wa = await getSetting('site_config:community_whatsapp_url').catch(() => null);
  return <RegisterForm whatsappUrl={wa && /^https:\/\//.test(wa) ? wa : null} />;
}
