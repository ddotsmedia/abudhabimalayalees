import type { Metadata } from 'next';
import { VerifyPhoneForm } from '@/components/auth/verify-phone-form';

export const metadata: Metadata = { title: 'Verify your phone | Abu Dhabi Malayalees' };

export default function VerifyPhonePage() {
  return <VerifyPhoneForm />;
}
