import type { Metadata } from 'next';
import { AdminProfessionsManager } from '@/components/admin/admin-professions-manager';

export const metadata: Metadata = { title: 'Manage Professions | Abu Dhabi Malayalees' };

export default function AdminProfessionsPage() {
  return <AdminProfessionsManager />;
}
