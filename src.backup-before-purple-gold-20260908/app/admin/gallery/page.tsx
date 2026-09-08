import type { Metadata } from 'next';
import { AdminGalleryManager } from '@/components/admin/admin-gallery-manager';

export const metadata: Metadata = { title: 'Manage Gallery | Abu Dhabi Malayalees' };

export default function AdminGalleryPage() {
  return <AdminGalleryManager />;
}
