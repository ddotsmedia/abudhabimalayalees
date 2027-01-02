'use client';

import { useState } from 'react';
import { MapPin, Plus, Star, Trash2, Pencil, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PlacesAutocompleteInput } from '@/components/ui/places-autocomplete-input';
import { UAE_EMIRATE_VALUES } from '@/server/db/schema/enums';
import { LocationMapPreview, type MapPin as MapPinType } from '@/components/business-directory/LocationMapPreview';

type LocationRow = {
  id: string | null;
  isHeadquarters: boolean;
  label: string;
  emirate: string;
  area: string | null;
  address: string | null;
  phone: string | null;
  whatsapp: string | null;
  latitude: number | null;
  longitude: number | null;
};

// Business Registration Steps 3-4 — Step 3's "Multiple Locations."
// Headquarters is read-only here (sourced from the business's own
// registration fields, edited via that same form higher up the page —
// see `business_locations.ts`'s own header comment); this component only
// manages the additional branch rows.
export function LocationsManager({ businessId }: { businessId: string }) {
  const utils = trpc.useUtils();
  const { data: locations, isLoading } = trpc.businesses.getLocations.useQuery({ businessId });
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const removeLocation = trpc.businesses.removeLocation.useMutation({
    onSuccess: () => utils.businesses.getLocations.invalidate({ businessId }),
  });

  const pins: MapPinType[] = (locations ?? [])
    .filter((l) => l.latitude != null && l.longitude != null)
    .map((l) => ({ id: l.id ?? 'hq', label: l.label, latitude: l.latitude as number, longitude: l.longitude as number }));

  const editingLocation = editingId ? (locations ?? []).find((l) => l.id === editingId) ?? null : null;

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4">
      <p className="text-sm font-medium text-foreground">Locations</p>

      {pins.length > 0 && <LocationMapPreview pins={pins} />}

      {isLoading && <p className="text-sm text-text-secondary">Loading locations…</p>}

      <div className="flex flex-col gap-2">
        {(locations ?? []).map((loc) => (
          <div key={loc.id ?? 'hq'} className="flex items-start justify-between gap-3 rounded-lg border border-border bg-muted/30 p-3">
            <div className="flex items-start gap-2">
              {loc.isHeadquarters ? <Star className="mt-0.5 size-4 shrink-0 text-gold" strokeWidth={2} /> : <MapPin className="mt-0.5 size-4 shrink-0 text-text-secondary" strokeWidth={1.75} />}
              <div>
                <p className="text-sm font-medium text-foreground">
                  {loc.label} {loc.isHeadquarters && <span className="text-xs text-gold-text">— Headquarters</span>}
                </p>
                <p className="text-xs text-text-secondary">
                  {[loc.address, loc.area, loc.emirate].filter(Boolean).join(', ')}
                </p>
                {loc.phone && <p className="text-xs text-text-secondary">{loc.phone}</p>}
              </div>
            </div>
            {!loc.isHeadquarters && loc.id && (
              <div className="flex shrink-0 items-center gap-1">
                <Button type="button" size="icon" variant="ghost" aria-label="Edit location" onClick={() => { setEditingId(loc.id); setShowForm(true); }}>
                  <Pencil className="size-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Remove location"
                  onClick={() => removeLocation.mutate({ id: loc.id! })}
                >
                  <Trash2 className="size-4 text-error" />
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>

      {!showForm ? (
        <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => { setEditingId(null); setShowForm(true); }}>
          <Plus className="size-4" /> Add another location
        </Button>
      ) : (
        <LocationForm
          businessId={businessId}
          initial={editingLocation}
          onDone={() => {
            setShowForm(false);
            setEditingId(null);
          }}
        />
      )}
    </div>
  );
}

function LocationForm({ businessId, initial, onDone }: { businessId: string; initial: LocationRow | null; onDone: () => void }) {
  const utils = trpc.useUtils();
  const [label, setLabel] = useState(initial?.label ?? '');
  const [emirate, setEmirate] = useState<(typeof UAE_EMIRATE_VALUES)[number] | ''>((initial?.emirate as (typeof UAE_EMIRATE_VALUES)[number]) ?? '');
  const [area, setArea] = useState(initial?.area ?? '');
  const [address, setAddress] = useState(initial?.address ?? '');
  const [latitude, setLatitude] = useState<number | null>(initial?.latitude ?? null);
  const [longitude, setLongitude] = useState<number | null>(initial?.longitude ?? null);
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [sameWhatsapp, setSameWhatsapp] = useState(!initial?.whatsapp || initial.whatsapp === initial.phone);
  const [whatsapp, setWhatsapp] = useState(initial?.whatsapp ?? '');
  const [error, setError] = useState<string | null>(null);

  const verifyAddress = trpc.geo.verifyAddress.useQuery({ address, emirate: emirate || undefined }, { enabled: false });
  const [verifyResult, setVerifyResult] = useState<'idle' | 'verified' | 'unverified' | 'unconfigured'>('idle');

  const addLocation = trpc.businesses.addLocation.useMutation({
    onSuccess: () => {
      utils.businesses.getLocations.invalidate({ businessId });
      onDone();
    },
  });
  const updateLocation = trpc.businesses.updateLocation.useMutation({
    onSuccess: () => {
      utils.businesses.getLocations.invalidate({ businessId });
      onDone();
    },
  });

  const onVerify = async () => {
    if (!address.trim()) return;
    const result = await verifyAddress.refetch();
    if (!result.data?.configured) {
      setVerifyResult('unconfigured');
      return;
    }
    setVerifyResult(result.data.verified ? 'verified' : 'unverified');
    if (result.data.latitude != null && result.data.longitude != null) {
      setLatitude(result.data.latitude);
      setLongitude(result.data.longitude);
    }
  };

  const onSubmit = async () => {
    setError(null);
    if (!label.trim() || !emirate || !address.trim()) {
      setError('Label, emirate, and address are required.');
      return;
    }
    const payload = {
      label: label.trim(),
      emirate,
      area: area.trim() || undefined,
      address: address.trim(),
      phone: phone.trim() || undefined,
      whatsapp: (sameWhatsapp ? phone : whatsapp).trim() || undefined,
      latitude: latitude ?? undefined,
      longitude: longitude ?? undefined,
    };
    try {
      if (initial?.id) {
        await updateLocation.mutateAsync({ id: initial.id, ...payload });
      } else {
        await addLocation.mutateAsync({ businessId, ...payload });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this location.');
    }
  };

  const saving = addLocation.isPending || updateLocation.isPending;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="loc-label">Location name</Label>
          <Input id="loc-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Dubai Branch" className="mt-1" />
        </div>
        <div>
          <Label htmlFor="loc-emirate">Emirate</Label>
          <Select value={emirate} onValueChange={(v) => setEmirate(v as (typeof UAE_EMIRATE_VALUES)[number])}>
            <SelectTrigger id="loc-emirate" className="mt-1 w-full">
              <SelectValue placeholder="Select emirate" />
            </SelectTrigger>
            <SelectContent>
              {UAE_EMIRATE_VALUES.map((e) => (
                <SelectItem key={e} value={e}>
                  {e}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="loc-area">Area</Label>
        <Input id="loc-area" value={area} onChange={(e) => setArea(e.target.value)} placeholder="e.g. Al Barsha" className="mt-1" />
      </div>

      <div>
        <Label htmlFor="loc-address">Street address</Label>
        <PlacesAutocompleteInput
          id="loc-address"
          value={address}
          onChange={(v) => {
            setAddress(v);
            setVerifyResult('idle');
          }}
          onPlaceSelect={(place) => {
            setLatitude(place.latitude);
            setLongitude(place.longitude);
          }}
          placeholder="Street, building"
        />
        <div className="mt-2 flex items-center gap-2">
          <Button type="button" size="sm" variant="outline" onClick={onVerify} disabled={!address.trim() || verifyAddress.isFetching}>
            {verifyAddress.isFetching ? <Loader2 className="size-3.5 animate-spin" /> : null} Verify address
          </Button>
          {verifyResult === 'verified' && (
            <span className="flex items-center gap-1 text-xs text-success">
              <CheckCircle2 className="size-3.5" /> Verified
            </span>
          )}
          {verifyResult === 'unverified' && (
            <span className="flex items-center gap-1 text-xs text-text-secondary">
              <AlertCircle className="size-3.5" /> Couldn&apos;t confirm this exact address
            </span>
          )}
          {verifyResult === 'unconfigured' && <span className="text-xs text-text-secondary">Address verification isn&apos;t configured on this deployment.</span>}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="loc-phone">Phone</Label>
          <Input id="loc-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+9715XXXXXXXX" className="mt-1" />
        </div>
        <div>
          <Label htmlFor="loc-whatsapp">WhatsApp</Label>
          <div className="mt-1 flex flex-col gap-1.5">
            <label className="flex items-center gap-1.5 text-xs text-text-secondary">
              <input type="checkbox" checked={sameWhatsapp} onChange={(e) => setSameWhatsapp(e.target.checked)} className="size-3.5" />
              Same as phone
            </label>
            {!sameWhatsapp && <Input id="loc-whatsapp" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="+9715XXXXXXXX" />}
          </div>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="button" size="sm" onClick={onSubmit} disabled={saving} className="bg-gold text-gold-foreground hover:bg-gold/85">
          {saving ? 'Saving…' : initial ? 'Save changes' : 'Add location'}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
