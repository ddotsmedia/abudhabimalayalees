import type { Metadata } from 'next';
import { AdminLlhRegistrationsManager } from '@/components/admin/admin-llh-registrations-manager';

export const metadata: Metadata = { title: 'LLH Registrations | Abudhabi Malayalees' };

export default function AdminLlhRegistrationsPage() {
  return <AdminLlhRegistrationsManager />;
}
