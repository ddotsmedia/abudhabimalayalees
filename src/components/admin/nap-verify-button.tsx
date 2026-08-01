'use client';

import { useRouter } from 'next/navigation';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';

// SEO Phase 7.7 — the one small client interactivity island on the
// otherwise deliberately server-only /admin/seo-audit page (see that
// page's own header comment on why it stays a plain server-rendered
// table everywhere else). `businesses.napVerifiedAt` is a real,
// persisted admin action (unlike the rest of this page's live-
// recomputed audits), so it genuinely needs a mutation — this is the
// minimal client boundary for it, not a reason to convert the whole
// page. `router.refresh()` re-runs the parent server component's own
// `createCaller` fetch after a successful mutation, rather than this
// component keeping its own separate client-side cache of admin data.
export function NapVerifyButton({ businessId, verifiedAt }: { businessId: string; verifiedAt: Date | string | null }) {
  const router = useRouter();
  const mutate = trpc.admin.markNapVerified.useMutation({
    onSuccess: () => router.refresh(),
  });

  if (verifiedAt) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
        <ShieldCheck className="size-3.5" />
        Verified {new Date(verifiedAt).toLocaleDateString('en-GB')}
      </span>
    );
  }

  return (
    <Button type="button" variant="outline" size="sm" disabled={mutate.isPending} onClick={() => mutate.mutate({ businessId })}>
      <CheckCircle2 className="size-3.5" />
      {mutate.isPending ? 'Marking...' : 'Mark verified'}
    </Button>
  );
}
