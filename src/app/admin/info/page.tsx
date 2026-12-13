import type { Metadata } from 'next';
import { AdminInfoManager } from '@/components/admin/admin-info-manager';

export const metadata: Metadata = { title: 'Manage Info Hub | Abu Dhabi Malayalees' };

export default function AdminInfoPage() {
  return <AdminInfoManager />;
}
