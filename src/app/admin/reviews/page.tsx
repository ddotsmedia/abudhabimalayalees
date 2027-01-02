import type { Metadata } from 'next';
import { AdminReviewsManager } from '@/components/admin/admin-reviews-manager';

export const metadata: Metadata = { title: 'Review Moderation | Abudhabi Malayalees' };

export default function AdminReviewsPage() {
  return <AdminReviewsManager />;
}
