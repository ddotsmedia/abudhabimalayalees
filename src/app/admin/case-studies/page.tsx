import type { Metadata } from 'next';
import { AdminCaseStudiesManager } from '@/components/admin/admin-case-studies-manager';

export const metadata: Metadata = { title: 'Case Studies | Abu Dhabi Malayalees' };

export default function AdminCaseStudiesPage() {
  return <AdminCaseStudiesManager />;
}
