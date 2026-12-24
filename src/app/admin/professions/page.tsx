import type { Metadata } from 'next';
import { AdminProfessionsManager } from '@/components/admin/admin-professions-manager';

export const metadata: Metadata = { title: 'Manage Professions | Abudhabi Malayalees' };

export default function AdminProfessionsPage() {
  return <AdminProfessionsManager />;
}
