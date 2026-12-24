import type { Metadata } from 'next';
import { AdminFeaturedBusinessesManager } from '@/components/admin/admin-featured-businesses-manager';

export const metadata: Metadata = { title: 'Featured Businesses | Abudhabi Malayalees' };

export default function AdminFeaturedBusinessesPage() {
  return <AdminFeaturedBusinessesManager />;
}
