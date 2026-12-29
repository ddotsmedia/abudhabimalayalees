import type { Metadata } from 'next';
import { InviteList } from '@/components/admin/invite-list';

export const metadata: Metadata = { title: 'Invite list | Abudhabi Malayalees' };

export default function AdminInvitesPage() {
  return <InviteList />;
}
