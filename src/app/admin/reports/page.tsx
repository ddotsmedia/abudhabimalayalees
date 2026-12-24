import type { Metadata } from 'next';
import { AdminReports } from '@/components/admin/admin-reports';

export const metadata: Metadata = { title: 'Reports | Abudhabi Malayalees' };

export default function AdminReportsPage() {
  return <AdminReports />;
}
