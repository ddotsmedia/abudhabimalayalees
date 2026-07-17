import type { Metadata } from 'next';
import { AdminVaultAudit } from '@/components/admin/admin-vault-audit';

export const metadata: Metadata = { title: 'Vault Audit | Abu Dhabi Malayalees' };

export default function AdminVaultAuditPage() {
  return <AdminVaultAudit />;
}
