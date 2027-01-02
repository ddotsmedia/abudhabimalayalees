import type { Metadata } from 'next';
import { AdminBulkImport } from '@/components/admin/admin-bulk-import';

export const metadata: Metadata = { title: 'Bulk Import | Abudhabi Malayalees' };

export default function AdminImportPage() {
  return <AdminBulkImport />;
}
