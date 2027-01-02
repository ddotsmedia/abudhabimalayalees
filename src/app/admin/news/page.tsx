import type { Metadata } from 'next';
import { AdminNewsManager } from '@/components/admin/admin-news-manager';

export const metadata: Metadata = { title: 'Manage News | Abudhabi Malayalees' };

export default function AdminNewsPage() {
  return <AdminNewsManager />;
}
