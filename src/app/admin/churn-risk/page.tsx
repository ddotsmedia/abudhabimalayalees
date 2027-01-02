import type { Metadata } from 'next';
import { AdminChurnRisk } from '@/components/admin/admin-churn-risk';

export const metadata: Metadata = { title: 'Churn Risk | Abudhabi Malayalees' };

export default function AdminChurnRiskPage() {
  return <AdminChurnRisk />;
}
