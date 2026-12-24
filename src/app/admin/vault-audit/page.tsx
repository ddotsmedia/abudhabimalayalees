import type { Metadata } from 'next';
import { AdminVaultAudit } from '@/components/admin/admin-vault-audit';

export const metadata: Metadata = { title: 'Vault Audit | Abudhabi Malayalees' };

export default function AdminVaultAuditPage() {
  return <AdminVaultAudit />;
}
