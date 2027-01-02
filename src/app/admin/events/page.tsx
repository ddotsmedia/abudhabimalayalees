import type { Metadata } from 'next';
import { AdminEventsManager } from '@/components/admin/admin-events-manager';

export const metadata: Metadata = { title: 'Manage Events | Abudhabi Malayalees' };

export default function AdminEventsPage() {
  return <AdminEventsManager />;
}
