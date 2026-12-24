import type { Metadata } from 'next';
import { AdminMembersManager } from '@/components/admin/admin-members-manager';

export const metadata: Metadata = { title: 'Manage Members | Abudhabi Malayalees' };

export default function AdminMembersPage() {
  return <AdminMembersManager />;
}
