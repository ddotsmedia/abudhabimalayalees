'use client';

import { trpc } from '@/lib/trpc/client';
import { BusinessPhotos } from '@/components/business-directory/business-photos';
import { showDate } from '@/lib/show-date';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

const label = (key: string) => key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()).replace(/ Url$/, ' link');

/** Readable text for any stored value; empty string means "nothing to show". */
function show(value: unknown): string {
  if (value === null || value === undefined || value === '' || value === false) return '';
  if (value === true) return 'Yes';
  if (value instanceof Date) return showDate(value);
  if (Array.isArray(value)) return value.map(show).filter(Boolean).join(', ');
  if (typeof value === 'object') return Object.entries(value).map(([k, v]) => (show(v) ? `${label(k)}: ${show(v)}` : '')).filter(Boolean).join('; ');
  return String(value);
}

// Shown in the card at the top, or internal bookkeeping an admin does not need before approving.
const HIDDEN = new Set(['id', 'ownerId', 'categoryId', 'name', 'logoUrl', 'logoAltText', 'coverImageUrl', 'coverImageAttribution', 'gallery', 'descriptionHtml', 'description', 'category', 'status', 'views', 'trendingScore', 'isFeatured', 'verificationStatus', 'verificationLevel', 'verificationNotes', 'verifiedAt', 'verifiedByAdminId', 'napVerifiedAt', 'verificationCheckedAt', 'addressVerifiedAt', 'updatedAt', 'createdAt', 'registrationCompletedAt']);
const EXPECTED = ['phone', 'whatsapp', 'email', 'area', 'address'];

/** Everything a business sent in, laid out like the public listing, before an admin decides. */
export function BusinessPreview({ id, onClose, actions }: { id: string; onClose: () => void; actions?: React.ReactNode }) {
  const utils = trpc.useUtils();
  const { data, isLoading, error } = trpc.businesses.adminPreview.useQuery({ id });
  const b = data?.business;
  const details = b ? Object.entries(b).filter(([k, v]) => !HIDDEN.has(k) && (show(v) || EXPECTED.includes(k))) : [];
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[90vh] w-[94vw] max-w-2xl flex-col overflow-hidden rounded-xl bg-card p-0">
        <div className="overflow-y-auto p-5 sm:p-6">
          <DialogTitle className="pr-10">{b ? `Preview: ${b.name}` : 'Preview'}</DialogTitle>
          {isLoading && <p className="mt-4 text-sm text-text-secondary">Loading...</p>}
          {error && <p role="alert" className="mt-4 text-sm text-error">{error.message}</p>}
          {b && (
            <>
              <div className="mt-4 overflow-hidden rounded-xl border border-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {b.coverImageUrl && <img src={b.coverImageUrl} alt="Cover" className="h-40 w-full object-cover" />}
                <div className="flex items-start gap-4 p-4">
                  {b.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.logoUrl} alt={b.logoAltText ?? 'Logo'} className="size-20 shrink-0 rounded-lg border border-border object-contain" />
                  ) : (
                    <span className="grid size-20 shrink-0 place-items-center rounded-lg bg-muted text-center text-xs text-text-secondary">No logo</span>
                  )}
                  <div className="min-w-0">
                    <p className="text-xl font-semibold break-words text-foreground">{b.name}</p>
                    <p className="text-sm text-text-secondary capitalize">{[b.category, b.area, b.emirate].filter(Boolean).join(' · ')}</p>
                  </div>
                </div>
                <p className="border-t border-border p-4 text-sm break-words whitespace-pre-line text-foreground">{b.description || 'No description given.'}</p>
              </div>

              <div className="mt-5">
                <BusinessPhotos business={b} onChange={() => void utils.businesses.adminPreview.invalidate({ id })} />
              </div>

              <h3 className="mt-5 text-sm font-semibold text-foreground">All submitted details</h3>
              <dl className="mt-2 grid gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
                {details.map(([k, v]) => (
                  <div key={k} className="min-w-0">
                    <dt className="text-text-secondary">{label(k)}</dt>
                    <dd className="break-words text-foreground">{show(v) || 'Not given'}</dd>
                  </div>
                ))}
                <div className="min-w-0">
                  <dt className="text-text-secondary">Registered by</dt>
                  <dd className="break-words text-foreground">{data.owner ? `${data.owner.name} (${data.owner.email})` : 'Added by admin or import'}</dd>
                </div>
                <div>
                  <dt className="text-text-secondary">Sent on</dt>
                  <dd className="text-foreground">{showDate(new Date(b.createdAt))}</dd>
                </div>
              </dl>
            </>
          )}
        </div>
        {b && actions && <div className="flex flex-wrap justify-end gap-2 border-t border-border p-4">{actions}</div>}
      </DialogContent>
    </Dialog>
  );
}
