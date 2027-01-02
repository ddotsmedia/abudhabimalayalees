'use client';

import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { COMPLIANCE_CHECK_TYPE_VALUES } from '@/server/db/schema/enums';

const CHECK_TYPE_LABELS: Record<(typeof COMPLIANCE_CHECK_TYPE_VALUES)[number], string> = {
  pii_protection: 'PII Protection',
  contact_accuracy: 'Contact Accuracy',
  license_current: 'License Current',
  business_hours: 'Business Hours',
};

// Registration Phase 4.3 task 3 — "admin dashboard shows compliance
// status per user/business." This is the aggregate view (pass/fail
// counts per check type); per-target detail lives in /admin/members and
// /admin/businesses instead (see AdminMemberComplianceBadge/
// AdminBusinessComplianceBadge) — a full per-member/per-business table
// on the dashboard itself would duplicate those pages.
export function AdminComplianceSummary() {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.admin.getComplianceSummary.useQuery();
  const [lastRunMessage, setLastRunMessage] = useState<string | null>(null);
  const runAudit = trpc.admin.runComplianceAudit.useMutation({
    onSuccess: (result) => {
      utils.admin.getComplianceSummary.invalidate();
      setLastRunMessage(
        `Audited ${result.membersAudited} members and ${result.businessesAudited} businesses — ${result.passCount} pass, ${result.failCount} fail.`
      );
    },
  });

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-lg font-semibold text-foreground">Compliance</h2>
        <Button size="sm" disabled={runAudit.isPending} className="bg-gold text-gold-foreground hover:bg-gold/85" onClick={() => runAudit.mutate()}>
          <ShieldCheck className="size-3.5" />
          {runAudit.isPending ? 'Running audit...' : 'Run compliance audit'}
        </Button>
      </div>
      {lastRunMessage && <p className="mt-2 text-sm text-text-secondary">{lastRunMessage}</p>}

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {COMPLIANCE_CHECK_TYPE_VALUES.map((type) => (
          <Card key={type} className="rounded-lg shadow-sm ring-border">
            <CardContent className="flex flex-col gap-1 py-4">
              <p className="text-sm text-text-secondary">{CHECK_TYPE_LABELS[type]}</p>
              {isLoading ? (
                <p className="font-heading text-xl font-semibold text-foreground">...</p>
              ) : (
                <p className="font-heading text-xl font-semibold text-foreground">
                  <span className="text-gold">{data?.[type].pass ?? 0}</span>
                  <span className="text-text-secondary"> / </span>
                  <span className="text-error">{data?.[type].fail ?? 0}</span>
                </p>
              )}
              <p className="text-xs text-text-secondary">pass / fail</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
