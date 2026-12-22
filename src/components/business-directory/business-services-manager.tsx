'use client';

import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_SERVICE_PHOTOS = 6;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

type MyBusiness = { id: string; name: string };
type MyService = {
  id: string;
  name: string;
  description: string | null;
  price: string | null;
  currency: string;
  durationMinutes: number | null;
  category: string | null;
  isActive: boolean;
  photos: string[];
};

function formatPrice(price: string | null, currency: string) {
  if (price == null) return 'Price on request';
  return `${currency} ${Number(price).toLocaleString()}`;
}

// Business Directory Phase 2.1 task 3 — "owner can add/edit/delete from
// /business-settings/services." One form handles both create and edit
// (an `existing` prop pre-fills it); photos, when re-submitted on an
// edit, replace the service's entire photo set (see
// businesses.updateService's own comment on that choice).
function ServiceForm({ businessId, existing, onSaved }: { businessId: string; existing?: MyService; onSaved: () => void }) {
  const [name, setName] = useState(existing?.name ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [price, setPrice] = useState(existing?.price ?? '');
  const [currency, setCurrency] = useState(existing?.currency ?? 'AED');
  const [durationMinutes, setDurationMinutes] = useState(existing?.durationMinutes?.toString() ?? '');
  const [category, setCategory] = useState(existing?.category ?? '');
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);
  const photosRef = useRef<HTMLInputElement>(null);

  const addService = trpc.businesses.addService.useMutation({ onSuccess: onSaved });
  const updateService = trpc.businesses.updateService.useMutation({ onSuccess: onSaved });
  const isPending = addService.isPending || updateService.isPending;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const files = Array.from(photosRef.current?.files ?? []).slice(0, MAX_SERVICE_PHOTOS);
    for (const f of files) {
      if (!(ACCEPTED_TYPES as readonly string[]).includes(f.type)) {
        setError('Only JPEG, PNG, GIF, or WebP images are supported.');
        return;
      }
      if (f.size > MAX_IMAGE_BYTES) {
        setError('Each photo must be 2MB or smaller.');
        return;
      }
    }

    try {
      const photos = files.length > 0 ? await Promise.all(files.map(async (f) => ({ filename: f.name, contentType: f.type as (typeof ACCEPTED_TYPES)[number], dataBase64: await fileToBase64(f) }))) : undefined;

      const base = {
        name: name.trim(),
        description: description.trim() || undefined,
        price: price.trim() ? Number(price) : undefined,
        currency: currency.trim() || undefined,
        durationMinutes: durationMinutes.trim() ? Number(durationMinutes) : undefined,
        category: category.trim() || undefined,
        isActive,
        photos,
      };

      if (existing) {
        await updateService.mutateAsync({ id: existing.id, ...base });
      } else {
        await addService.mutateAsync({ businessId, ...base });
      }
    } catch {
      // surfaced via addService.error/updateService.error below
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="svc-name">Name</Label>
        <Input id="svc-name" value={name} onChange={(e) => setName(e.target.value)} required />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="svc-description">Description (optional)</Label>
        <Textarea id="svc-description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="col-span-1 flex flex-col gap-1.5">
          <Label htmlFor="svc-price">Price (optional)</Label>
          <Input id="svc-price" type="number" min={0} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="svc-currency">Currency</Label>
          <Input id="svc-currency" value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} maxLength={3} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="svc-duration">Duration (min)</Label>
          <Input id="svc-duration" type="number" min={1} value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="svc-category">Category</Label>
          <Input id="svc-category" value={category} onChange={(e) => setCategory(e.target.value)} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="svc-photos">Photos (optional, up to {MAX_SERVICE_PHOTOS}{existing ? ' — replaces existing photos' : ''})</Label>
        <input id="svc-photos" ref={photosRef} type="file" accept={ACCEPTED_TYPES.join(',')} multiple className="text-sm" />
      </div>
      <Label className="w-fit">
        <Checkbox checked={isActive} onCheckedChange={(c) => setIsActive(c === true)} />
        Active (visible on your public profile)
      </Label>

      {(error || addService.error || updateService.error) && (
        <p className="text-sm text-error">{error ?? addService.error?.message ?? updateService.error?.message}</p>
      )}

      <Button type="submit" disabled={!name.trim() || isPending} className="bg-gold text-gold-foreground hover:bg-gold/85">
        {isPending ? 'Saving...' : existing ? 'Save changes' : 'Add service'}
      </Button>
    </form>
  );
}

function BusinessServicesSection({ business }: { business: MyBusiness }) {
  const utils = trpc.useUtils();
  const [dialogState, setDialogState] = useState<'closed' | 'add' | MyService>('closed');
  const { data: myServices, isLoading } = trpc.businesses.getMyServices.useQuery({ businessId: business.id });
  const deleteService = trpc.businesses.deleteService.useMutation({ onSuccess: () => utils.businesses.getMyServices.invalidate({ businessId: business.id }) });

  const onSaved = () => {
    utils.businesses.getMyServices.invalidate({ businessId: business.id });
    setDialogState('closed');
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-semibold text-gold-foreground">{business.name}</h2>
        <Button size="sm" onClick={() => setDialogState('add')} className="bg-gold text-gold-foreground hover:bg-gold/85">
          <Plus className="size-4" />
          Add Service
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-16 rounded-lg" />
      ) : !myServices || myServices.length === 0 ? (
        <p className="text-sm text-text-secondary">No services listed yet.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {(myServices as MyService[]).map((svc) => (
            <div key={svc.id} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-gold-foreground">{svc.name}</p>
                <p className="truncate text-xs text-text-secondary">
                  {formatPrice(svc.price, svc.currency)}
                  {svc.durationMinutes ? ` · ${svc.durationMinutes} min` : ''}
                  {svc.category ? ` · ${svc.category}` : ''}
                  {!svc.isActive ? ' · Inactive' : ''}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button variant="outline" size="sm" onClick={() => setDialogState(svc)}>
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (confirm(`Delete "${svc.name}"? This cannot be undone.`)) deleteService.mutate({ id: svc.id });
                  }}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogState !== 'closed'} onOpenChange={(open) => !open && setDialogState('closed')}>
        {dialogState !== 'closed' && (
          <DialogContent className="max-h-[85vh] w-[92vw] max-w-lg overflow-y-auto rounded-xl bg-card p-6">
            <DialogTitle>{dialogState === 'add' ? `New service — ${business.name}` : `Edit — ${dialogState.name}`}</DialogTitle>
            <div className="mt-4">
              <ServiceForm businessId={business.id} existing={dialogState === 'add' ? undefined : dialogState} onSaved={onSaved} />
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

export function BusinessServicesManager() {
  const { data: myBusinesses, isLoading } = trpc.businesses.getMyBusinesses.useQuery();

  if (isLoading) return <Skeleton className="h-32 rounded-lg" />;

  const businesses = (myBusinesses as MyBusiness[] | undefined) ?? [];

  if (businesses.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <Package className="size-8 text-text-secondary" strokeWidth={1.5} />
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
        <BusinessServicesSection key={business.id} business={business} />
      ))}
    </div>
  );
}
