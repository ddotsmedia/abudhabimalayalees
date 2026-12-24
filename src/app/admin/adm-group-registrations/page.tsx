import type { Metadata } from 'next';
import { AdminAdmGroupRegistrationsManager } from '@/components/admin/admin-adm-group-registrations-manager';

export const metadata: Metadata = { title: 'ADM Group Registrations | Abudhabi Malayalees' };

export default function AdminAdmGroupRegistrationsPage() {
  return <AdminAdmGroupRegistrationsManager />;
}
