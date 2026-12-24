import type { Metadata } from 'next';
import { AdminOffersManager } from '@/components/admin/admin-offers-manager';

export const metadata: Metadata = { title: 'Manage member offers | Abudhabi Malayalees' };

export default function AdminOffersPage() {
  return <AdminOffersManager />;
}
