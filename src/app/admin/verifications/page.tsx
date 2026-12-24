import type { Metadata } from 'next';
import { AdminVerifications } from '@/components/admin/admin-verifications';

export const metadata: Metadata = { title: 'Verifications | Abudhabi Malayalees' };

export default function AdminVerificationsPage() {
  return <AdminVerifications />;
}
