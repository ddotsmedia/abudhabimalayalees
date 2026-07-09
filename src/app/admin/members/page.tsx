import type { Metadata } from 'next';
import { AdminMembersManager } from '@/components/admin/admin-members-manager';

export const metadata: Metadata = { title: 'Manage Members | Abu Dhabi Malayalees' };

export default function AdminMembersPage() {
  return <AdminMembersManager />;
}
