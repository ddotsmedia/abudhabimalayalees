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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MOQ_UNIT_VALUES } from '@/server/db/schema/enums';
import { formatUnitPrice, type ProductRow } from '@/components/business-directory/products-grid';
import { CategoryCascadeSelect } from '@/components/business-directory/category-cascade-select';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_PRODUCT_PHOTOS = 6;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

type MyBusiness = { id: string; name: string };
type MyProduct = Omit<ProductRow, 'businessName'> & { isActive: boolean };

// Business Directory Phase 9.1 task 3 — "owner can add/edit/delete via
// /business-settings/products." Same structure as Business Directory
// Phase 2.1's `ServiceForm`/`BusinessServicesManager` — one form
// handles both create and edit, photos (when re-submitted on an edit)
// replace the product's entire photo array, same convention
// `updateService`/`updateProduct` both use.
function ProductForm({ businessId, existing, onSaved }: { businessId: string; existing?: MyProduct; onSaved: () => void }) {
  const [name, setName] = useState(existing?.name ?? '');
  const [sku, setSku] = useState(existing?.sku ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [category, setCategory] = useState(existing?.category ?? '');
  // Business Directory Phase 10.2 — the structured leaf assignment,
  // driven by `CategoryCascadeSelect` below. `undefined` here means
  // "no structured category chosen" — the free-text `category` field
  // above stays untouched/editable in that case; once a leaf is
  // picked, `addProduct`/`updateProduct` overwrite `category` from the
  // leaf's own name server-side (see businesses.ts's own comment on
  // that), so the free-text input becomes read-only display of that
  // choice rather than a second source of truth.
  const [categoryId, setCategoryId] = useState<string | undefined>(existing?.categoryId ?? undefined);
  const [unitPrice, setUnitPrice] = useState(existing?.unitPrice ?? '');
  const [currency, setCurrency] = useState(existing?.currency ?? 'AED');
  const [minOrderQuantity, setMinOrderQuantity] = useState(existing?.minOrderQuantity?.toString() ?? '1');
  const [moqUnit, setMoqUnit] = useState<(typeof MOQ_UNIT_VALUES)[number]>(existing?.moqUnit ?? 'pieces');
  const [leadTimeDays, setLeadTimeDays] = useState(existing?.leadTimeDays?.toString() ?? '');
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);
  const photosRef = useRef<HTMLInputElement>(null);

  const addProduct = trpc.businesses.addProduct.useMutation({ onSuccess: onSaved });
  const updateProduct = trpc.businesses.updateProduct.useMutation({ onSuccess: onSaved });
  const isPending = addProduct.isPending || updateProduct.isPending;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const files = Array.from(photosRef.current?.files ?? []).slice(0, MAX_PRODUCT_PHOTOS);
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

    if (!unitPrice.trim()) {
      setError('Price is required.');
      return;
    }

    try {
      const photos =
        files.length > 0
          ? await Promise.all(files.map(async (f) => ({ filename: f.name, contentType: f.type as (typeof ACCEPTED_TYPES)[number], dataBase64: await fileToBase64(f) })))
          : undefined;

      const base = {
        name: name.trim(),
        sku: sku.trim() || undefined,
        description: description.trim() || undefined,
        category: category.trim() || undefined,
        categoryId,
        unitPrice: Number(unitPrice),
        currency: currency.trim() || undefined,
        minOrderQuantity: minOrderQuantity.trim() ? Number(minOrderQuantity) : undefined,
        moqUnit,
        leadTimeDays: leadTimeDays.trim() ? Number(leadTimeDays) : undefined,
        isActive,
        photos,
      };

      if (existing) {
        await updateProduct.mutateAsync({ id: existing.id, ...base });
      } else {
        await addProduct.mutateAsync({ businessId, ...base });
      }
    } catch {
      // surfaced via addProduct.error/updateProduct.error below
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="prod-name">Name</Label>
        <Input id="prod-name" value={name} onChange={(e) => setName(e.target.value)} required />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="prod-sku">SKU (optional)</Label>
        <Input id="prod-sku" value={sku} onChange={(e) => setSku(e.target.value)} />
      </div>

      {/* Business Directory Phase 10.2 task 3 -- cascading Level 1 ->
          Level 2 -> Level 3 category selector, driving the new
          structured `categoryId`. */}
      <CategoryCascadeSelect value={categoryId} onChange={setCategoryId} />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="prod-category">Category text (optional)</Label>
        <Input
          id="prod-category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          disabled={!!categoryId}
          placeholder={categoryId ? 'Set automatically from your selection above' : 'e.g. Steel Pipes'}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="prod-description">Description (optional)</Label>
        <Textarea id="prod-description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="col-span-1 flex flex-col gap-1.5">
          <Label htmlFor="prod-price">Price per unit</Label>
          <Input id="prod-price" type="number" min={0} step="0.01" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} required />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="prod-currency">Currency</Label>
          <Input id="prod-currency" value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} maxLength={3} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="prod-moq">MOQ</Label>
          <Input id="prod-moq" type="number" min={1} value={minOrderQuantity} onChange={(e) => setMinOrderQuantity(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="prod-moq-unit">MOQ Unit</Label>
          <Select value={moqUnit} onValueChange={(v) => v && setMoqUnit(v as typeof moqUnit)}>
            <SelectTrigger id="prod-moq-unit" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MOQ_UNIT_VALUES.map((u) => (
                <SelectItem key={u} value={u}>
                  {u}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="prod-lead-time">Lead time (days, optional)</Label>
        <Input id="prod-lead-time" type="number" min={0} value={leadTimeDays} onChange={(e) => setLeadTimeDays(e.target.value)} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="prod-photos">Photos (optional, up to {MAX_PRODUCT_PHOTOS}{existing ? ' — replaces existing photos' : ''})</Label>
        <input id="prod-photos" ref={photosRef} type="file" accept={ACCEPTED_TYPES.join(',')} multiple className="text-sm" />
      </div>
      <Label className="w-fit">
        <Checkbox checked={isActive} onCheckedChange={(c) => setIsActive(c === true)} />
        Active (visible on your public profile)
      </Label>

      {(error || addProduct.error || updateProduct.error) && (
        <p className="text-sm text-error">{error ?? addProduct.error?.message ?? updateProduct.error?.message}</p>
      )}

      <Button type="submit" disabled={!name.trim() || !unitPrice.trim() || isPending} className="bg-gold text-gold-foreground hover:bg-gold/85">
        {isPending ? 'Saving...' : existing ? 'Save changes' : 'Add product'}
      </Button>
    </form>
  );
}

function BusinessProductsSection({ business }: { business: MyBusiness }) {
  const utils = trpc.useUtils();
  const [dialogState, setDialogState] = useState<'closed' | 'add' | MyProduct>('closed');
  const { data: myProducts, isLoading } = trpc.businesses.getMyProducts.useQuery({ businessId: business.id });
  const deleteProduct = trpc.businesses.deleteProduct.useMutation({ onSuccess: () => utils.businesses.getMyProducts.invalidate({ businessId: business.id }) });

  const onSaved = () => {
    utils.businesses.getMyProducts.invalidate({ businessId: business.id });
    setDialogState('closed');
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-semibold text-foreground">{business.name}</h2>
        <Button size="sm" onClick={() => setDialogState('add')} className="bg-gold text-gold-foreground hover:bg-gold/85">
          <Plus className="size-4" />
          Add Product
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-16 rounded-lg" />
      ) : !myProducts || myProducts.length === 0 ? (
        <p className="text-sm text-text-secondary">No products listed yet.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {(myProducts as MyProduct[]).map((prod) => (
            <div key={prod.id} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{prod.name}</p>
                <p className="truncate text-xs text-text-secondary">
                  {formatUnitPrice(prod.unitPrice, prod.currency, prod.moqUnit)}
                  {` · MOQ ${prod.minOrderQuantity} ${prod.moqUnit}`}
                  {prod.leadTimeDays != null ? ` · Lead time ${prod.leadTimeDays}d` : ''}
                  {!prod.isActive ? ' · Inactive' : ''}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button variant="outline" size="sm" onClick={() => setDialogState(prod)}>
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (confirm(`Delete "${prod.name}"? This cannot be undone.`)) deleteProduct.mutate({ id: prod.id });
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
            <DialogTitle>{dialogState === 'add' ? `New product — ${business.name}` : `Edit — ${dialogState.name}`}</DialogTitle>
            <div className="mt-4">
              <ProductForm businessId={business.id} existing={dialogState === 'add' ? undefined : dialogState} onSaved={onSaved} />
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

export function BusinessProductsManager() {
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
        <BusinessProductsSection key={business.id} business={business} />
      ))}
    </div>
  );
}
