import type { Metadata } from 'next';
import { AdminClassifiedsManager } from '@/components/admin/admin-classifieds-manager';

export const metadata: Metadata = { title: 'Manage Classifieds | Abudhabi Malayalees' };

export default function AdminClassifiedsPage() {
  return <AdminClassifiedsManager />;
}
