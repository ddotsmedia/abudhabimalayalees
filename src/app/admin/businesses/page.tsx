import type { Metadata } from 'next';
import { AdminBusinessesManager } from '@/components/admin/admin-businesses-manager';

export const metadata: Metadata = { title: 'Manage Businesses | Abu Dhabi Malayalees' };

export default function AdminBusinessesPage() {
  return <AdminBusinessesManager />;
}
