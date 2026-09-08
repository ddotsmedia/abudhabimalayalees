import type { Metadata } from 'next';
import { AdminVerifications } from '@/components/admin/admin-verifications';

export const metadata: Metadata = { title: 'Verifications | Abu Dhabi Malayalees' };

export default function AdminVerificationsPage() {
  return <AdminVerifications />;
}
