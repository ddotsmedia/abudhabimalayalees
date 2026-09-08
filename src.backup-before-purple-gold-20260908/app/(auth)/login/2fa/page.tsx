import type { Metadata } from 'next';
import { Login2faForm } from '@/components/auth/login-2fa-form';

export const metadata: Metadata = { title: 'Two-factor verification | Abu Dhabi Malayalees' };

export default function Login2faPage() {
  return <Login2faForm />;
}
