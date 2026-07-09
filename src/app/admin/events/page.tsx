import type { Metadata } from 'next';
import { AdminEventsManager } from '@/components/admin/admin-events-manager';

export const metadata: Metadata = { title: 'Manage Events | Abu Dhabi Malayalees' };

export default function AdminEventsPage() {
  return <AdminEventsManager />;
}
