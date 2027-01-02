'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Building2, RefreshCw, Unplug } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

type MyBusiness = { id: string; name: string };

const SYNC_STATUS_LABELS: Record<string, string> = {
  not_connected: 'Not connected',
  connected: 'Connected',
  sync_failed: 'Sync failed',
};

// SEO Phase 4.2 task 5 — "/business-settings/integrations" connection
// status card, same per-business-section shape as
// BusinessVerificationManager (Business Directory Phase 8.1). The
// "Connect" button is disabled and shows a real "not available yet"
// state whenever `getGmbConnectionStatus.configured` is false — true in
// every real environment right now, since GOOGLE_BUSINESS_PROFILE_ENABLED
// is unset (see BLOCKERS.md and src/lib/google-business-profile.ts's
// own reconciliation) — never a button that would 500 if clicked.
function BusinessGmbSection({ business }: { business: MyBusiness }) {
  const utils = trpc.useUtils();
  const { data: status, isLoading } = trpc.businesses.getGmbConnectionStatus.useQuery({ businessId: business.id });
  const [error, setError] = useState<string | null>(null);

  const connect = trpc.businesses.connectGoogleMyBusiness.useMutation({
    onSuccess: (result) => {
      if (result.configured) {
        window.location.href = result.redirectUrl;
      } else {
        setError('Google Business Profile integration is not available yet — it requires a Google-side access grant this app does not currently have.');
      }
    },
  });
  const sync = trpc.businesses.syncToGoogleMyBusiness.useMutation({
    onSuccess: () => utils.businesses.getGmbConnectionStatus.invalidate({ businessId: business.id }),
  });
  const disconnect = trpc.businesses.disconnectGoogleMyBusiness.useMutation({
    onSuccess: () => utils.businesses.getGmbConnectionStatus.invalidate({ businessId: business.id }),
  });

  const isConnected = status?.syncStatus === 'connected';

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <h2 className="font-heading text-lg font-semibold text-foreground">{business.name}</h2>

      {isLoading ? (
        <Skeleton className="h-10 rounded-lg" />
      ) : (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="flex items-center gap-1.5 rounded-full bg-gold/10 px-2.5 py-1 font-medium text-foreground/90">
            <Building2 className="size-3.5 text-gold" />
            {SYNC_STATUS_LABELS[status?.syncStatus ?? 'not_connected']}
          </span>
          {status && !status.configured && (
            <span className="text-text-secondary">Google Business Profile sync is not available on this site yet.</span>
          )}
          {status?.lastSyncedAt && (
            <span className="text-text-secondary">Last synced {new Date(status.lastSyncedAt).toLocaleString('en-GB')}</span>
          )}
          {status?.lastSyncError && <span className="text-error">Last sync error: {status.lastSyncError}</span>}
        </div>
      )}

      <p className="text-sm text-text-secondary">
        Connect your Google Business Profile listing to keep your name, address, phone, and hours in sync automatically
        whenever you update your business profile here.
      </p>

      {error && <p className="text-sm text-error">{error}</p>}
      {connect.error && <p className="text-sm text-error">{connect.error.message}</p>}
      {sync.error && <p className="text-sm text-error">{sync.error.message}</p>}
      {disconnect.error && <p className="text-sm text-error">{disconnect.error.message}</p>}

      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        {!isConnected ? (
          <Button
            onClick={() => {
              setError(null);
              connect.mutate({ businessId: business.id });
            }}
            disabled={connect.isPending || (status ? !status.configured : false)}
            title={status && !status.configured ? 'Not available yet — requires a Google-side access grant this app does not currently have.' : undefined}
            className="bg-gold text-gold-foreground hover:bg-gold/85"
          >
            <Building2 className="size-4" />
            {connect.isPending ? 'Connecting...' : 'Connect Google Business Profile'}
          </Button>
        ) : (
          <>
            <Button
              variant="outline"
              onClick={() => sync.mutate({ businessId: business.id })}
              disabled={sync.isPending}
            >
              <RefreshCw className="size-4" />
              {sync.isPending ? 'Syncing...' : 'Sync now'}
            </Button>
            <Button
              variant="outline"
              onClick={() => disconnect.mutate({ businessId: business.id })}
              disabled={disconnect.isPending}
              className="text-error hover:text-error"
            >
              <Unplug className="size-4" />
              {disconnect.isPending ? 'Disconnecting...' : 'Disconnect'}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

export function BusinessGmbIntegrationManager() {
  const { data: myBusinesses, isLoading } = trpc.businesses.getMyBusinesses.useQuery();

  if (isLoading) return <Skeleton className="h-32 rounded-lg" />;

  const businesses = (myBusinesses as MyBusiness[] | undefined) ?? [];

  if (businesses.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <Building2 className="size-8 text-text-secondary" strokeWidth={1.5} />
        <p className="text-text-secondary">You don&apos;t have any registered businesses yet.</p>
        <Button render={<Link href="/business-register" />} className="bg-gold text-gold-foreground hover:bg-gold/85">
          Register a business
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {businesses.map((business) => (
        <BusinessGmbSection key={business.id} business={business} />
      ))}
    </div>
  );
}
