const CHECK_TYPE_LABELS: Record<string, string> = {
  pii_protection: 'PII Protection',
  contact_accuracy: 'Contact Accuracy',
  license_current: 'License Current',
  business_hours: 'Business Hours',
};

export type ComplianceCheckRow = { complianceCheckType: string; status: string; lastCheckedAt: Date | string; nextCheckAt: Date | string };

// Registration Phase 4.3 — shared between the member and business
// compliance dialogs in admin-members-manager.tsx/
// admin-businesses-manager.tsx, so both render the same way.
export function ComplianceCheckList({ checks }: { checks: ComplianceCheckRow[] }) {
  if (checks.length === 0) {
    return <p className="text-sm text-text-secondary">No audit has run yet — use &ldquo;Run compliance audit&rdquo; on the dashboard.</p>;
  }

  return (
    <ul className="flex flex-col gap-2">
      {checks.map((check) => (
        <li key={check.complianceCheckType} className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
          <span className="text-foreground">{CHECK_TYPE_LABELS[check.complianceCheckType] ?? check.complianceCheckType}</span>
          <span className={check.status === 'pass' ? 'font-medium text-gold' : 'font-medium text-error'}>
            {check.status === 'pass' ? 'Pass' : 'Fail'}
          </span>
        </li>
      ))}
    </ul>
  );
}
