import type { Metadata } from 'next';
import { RegistrationsManager } from '@/components/admin/registrations-manager';

export const metadata: Metadata = { title: 'Group Members | Abudhabi Malayalees' };

export default function AdminAdmGroupRegistrationsPage() {
  return <RegistrationsManager kind="group" />;
}
