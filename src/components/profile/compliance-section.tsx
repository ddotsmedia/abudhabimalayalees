'use client';

import { showDate } from '@/lib/show-date';
import { useEffect } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

// Registration Phase 4.3 — shared by /profile (task 3's own "compliance
// card") and /complete-profile (task 3's "checkbox at end" gating the
// save action). Auto-saves on toggle, same "instant, not part of a big
// form submit" pattern as SkillsSection/ProfileVisibilitySection — a
// consent checkbox is its own action, not a field bundled into whatever
// else the surrounding form happens to be saving. `onStatusChange` lets
// /complete-profile's parent know whether both are currently accepted
// without owning this query itself.
export function ComplianceSection({ onStatusChange }: { onStatusChange?: (bothAccepted: boolean) => void }) {
  const { data, isLoading } = trpc.profile.getComplianceStatus.useQuery();
  const utils = trpc.useUtils();
  const update = trpc.profile.updateComplianceStatus.useMutation({
    onSuccess: () => utils.profile.getComplianceStatus.invalidate(),
  });

  const privacyAccepted = data?.hasAgreedToPrivacyPolicy ?? false;
  const dataProcessingAccepted = data?.hasAgreedToDataProcessing ?? false;

  useEffect(() => {
    onStatusChange?.(privacyAccepted && dataProcessingAccepted);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onStatusChange is a fresh closure from the parent every render; re-running only when the actual accepted values change is intentional.
  }, [privacyAccepted, dataProcessingAccepted]);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <Skeleton className="h-5 w-40 rounded" />
        <Skeleton className="h-8 rounded-lg" />
        <Skeleton className="h-8 rounded-lg" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div>
        <h2 className="font-heading text-lg font-semibold text-foreground">Compliance</h2>
        <p className="text-sm text-text-secondary">Required to use Abudhabi Malayalees.</p>
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          id="agree-privacy"
          checked={privacyAccepted}
          onCheckedChange={(c) => update.mutate({ hasAgreedToPrivacyPolicy: c === true, hasAgreedToDataProcessing: dataProcessingAccepted })}
        />
        <Label htmlFor="agree-privacy" className="block leading-relaxed font-normal">
          I agree to the{' '}
          <Link href="/privacy" target="_blank" className="text-gold-text underline">
            Privacy Policy
          </Link>
        </Label>
        {privacyAccepted && <CheckCircle2 className="size-4 text-success" />}
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          id="agree-data-processing"
          checked={dataProcessingAccepted}
          onCheckedChange={(c) => update.mutate({ hasAgreedToPrivacyPolicy: privacyAccepted, hasAgreedToDataProcessing: c === true })}
        />
        <Label htmlFor="agree-data-processing" className="block leading-relaxed font-normal">
          I consent to data processing as described in the{' '}
          <Link href="/terms" target="_blank" className="text-gold-text underline">
            Terms of Service
          </Link>
        </Label>
        {dataProcessingAccepted && <CheckCircle2 className="size-4 text-success" />}
      </div>

      <p aria-live="polite" className="sr-only">
        {update.isSuccess ? 'Preference saved.' : ''}
      </p>

      {data?.agreedAt && (
        <p className="text-xs text-text-secondary">Agreed on {showDate(new Date(data.agreedAt))}</p>
      )}
    </div>
  );
}
