import type { Metadata } from 'next';
import { AdminEmailCampaigns } from '@/components/admin/admin-email-campaigns';

export const metadata: Metadata = { title: 'Email Campaigns | Abu Dhabi Malayalees' };

export default function AdminEmailPage() {
  return <AdminEmailCampaigns />;
}
