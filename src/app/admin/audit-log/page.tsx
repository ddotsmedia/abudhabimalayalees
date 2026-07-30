import type { Metadata } from 'next';
import { AdminAuditLog } from '@/components/admin/admin-audit-log';

export const metadata: Metadata = { title: 'Audit Log | Abu Dhabi Malayalees' };

export default function AdminAuditLogPage() {
  return <AdminAuditLog />;
}
