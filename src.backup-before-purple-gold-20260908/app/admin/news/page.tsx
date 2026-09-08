import type { Metadata } from 'next';
import { AdminNewsManager } from '@/components/admin/admin-news-manager';

export const metadata: Metadata = { title: 'Manage News | Abu Dhabi Malayalees' };

export default function AdminNewsPage() {
  return <AdminNewsManager />;
}
