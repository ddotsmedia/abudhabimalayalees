import type { Metadata } from 'next';
import { RegistrationsManager } from '@/components/admin/registrations-manager';

export const metadata: Metadata = { title: 'LLH Registrations | Abudhabi Malayalees' };

export default function AdminLlhRegistrationsPage() {
  return <RegistrationsManager kind="llh" />;
}
