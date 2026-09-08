import type { Metadata } from 'next';
import { AdminJobsManager } from '@/components/admin/admin-jobs-manager';

export const metadata: Metadata = { title: 'Manage Jobs | Abu Dhabi Malayalees' };

export default function AdminJobsPage() {
  return <AdminJobsManager />;
}
