'use client';

import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { AMENITY_GROUPS, AMENITY_LABELS, type Amenity } from '@/lib/business-amenities';
import { PRICE_TIER_VALUES, type PriceTier } from '@/server/db/schema/enums';
import { LocationMapPreview, type MapPin } from '@/components/business-directory/LocationMapPreview';

const MAX_SPECIALIZATION_TAGS = 20;

const PRICE_TIER_COPY: Record<PriceTier, { symbol: string; label: string; hint: string }> = {
  budget: { symbol: '$', label: 'Budget', hint: 'Most items under AED 50' },
  mid: { symbol: '$$', label: 'Mid-range', hint: 'AED 50 - AED 150' },
  upscale: { symbol: '$$$', label: 'Upscale', hint: 'AED 150 - AED 400' },
  luxury: { symbol: '$$$$', label: 'Luxury', hint: 'AED 400+' },
};

// Business Registration Steps 5-7 — Step 6 "Services & Specializations."
// Same settings-card-section pattern as the rest of this file. Operating
// Hours is deliberately NOT rebuilt here — `OperatingHoursEditor` (Steps
// 3-4) already renders in this same per-business stack and already
// covers per-day hours, a 24h toggle, copy-to-all, presets, and
// holiday-date overrides, which is everything Step 6's own "Operating
// Hours (Detailed)" asks for. Certifications is likewise not rebuilt —
// `CertificationsEditor` (Business Directory Phase 8.3/8.4) already
// renders in this stack and now also supports a real certificate-image
// upload (see `uploadCertificationImage`); this component only adds the
// genuinely new pieces the brief asks for that didn't already exist:
// specialization tags, grouped amenities, a self-declared price tier,
// and delivery service-area coverage.
export function ServicesAmenitiesSection({ businessId, latitude, longitude }: { businessId: string; latitude: number | null; longitude: number | null }) {
  return (
    <div className="flex flex-col gap-5 border-t border-border pt-4" id={`services-section-${businessId}`}>
      <p className="text-sm font-medium text-foreground">Services &amp; Specializations</p>
      <SpecializationTagsEditor businessId={businessId} />
      <AmenitiesGroupedEditor businessId={businessId} />
      <PriceTierEditor businessId={businessId} />
      <ServiceAreasEditor businessId={businessId} latitude={latitude} longitude={longitude} />
    </div>
  );
}

type MyBusinessLite = { specializationTags: string[]; amenities: string[] | null; priceTier: PriceTier | null; serviceAreas: string[]; serviceRadiusKm: number | null };

function useMyBusinessLite(businessId: string): MyBusinessLite | undefined {
  const { data } = trpc.businesses.getMyBusinesses.useQuery();
  const row = (data as (MyBusinessLite & { id: string })[] | undefined)?.find((b) => b.id === businessId);
  return row;
}

function SpecializationTagsEditor({ businessId }: { businessId: string }) {
  const utils = trpc.useUtils();
  const business = useMyBusinessLite(businessId);
  const [tags, setTags] = useState<string[] | null>(null);
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const update = trpc.businesses.updateMyBusiness.useMutation({
    onSuccess: () => utils.businesses.getMyBusinesses.invalidate(),
  });

  const current = tags ?? business?.specializationTags ?? [];

  const addTag = () => {
    setError(null);
    const trimmed = input.trim();
    if (!trimmed) return;
    if (current.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      setInput('');
      return;
    }
    if (current.length >= MAX_SPECIALIZATION_TAGS) {
      setError(`Up to ${MAX_SPECIALIZATION_TAGS} tags.`);
      return;
    }
    const next = [...current, trimmed];
    setTags(next);
    setInput('');
    update.mutate({ id: businessId, specializationTags: next });
  };

  const removeTag = (tag: string) => {
    const next = current.filter((t) => t !== tag);
    setTags(next);
    update.mutate({ id: businessId, specializationTags: next });
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <Label>Services / products offered</Label>
        <span className="text-xs text-text-secondary">
          {current.length}/{MAX_SPECIALIZATION_TAGS}
        </span>
      </div>
      {current.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {current.map((tag) => (
            <li key={tag} className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs text-foreground">
              {tag}
              <button
                type="button"
                aria-label={`Remove ${tag}`}
                onClick={() => removeTag(tag)}
                className="rounded-full text-text-secondary outline-none hover:text-error focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addTag();
            }
          }}
          placeholder="e.g. Italian, Delivery, Catering"
          disabled={current.length >= MAX_SPECIALIZATION_TAGS}
          className="flex-1"
        />
        <Button type="button" variant="outline" size="sm" onClick={addTag} disabled={!input.trim() || current.length >= MAX_SPECIALIZATION_TAGS} className="gap-1.5">
          <Plus className="size-3.5" /> Add
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-error">
          {error}
        </p>
      )}
    </div>
  );
}

function AmenitiesGroupedEditor({ businessId }: { businessId: string }) {
  const utils = trpc.useUtils();
  const business = useMyBusinessLite(businessId);
  const [selected, setSelected] = useState<string[] | null>(null);
  const [saved, setSaved] = useState(false);
  const update = trpc.businesses.updateMyBusiness.useMutation({
    onSuccess: () => {
      utils.businesses.getMyBusinesses.invalidate();
      setSaved(true);
    },
  });

  const current = selected ?? business?.amenities ?? [];

  const toggle = (value: Amenity, checked: boolean) => {
    setSaved(false);
    const next = checked ? [...current, value] : current.filter((v) => v !== value);
    setSelected(next);
  };

  const onSave = () => update.mutate({ id: businessId, amenities: current as Amenity[] });

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <Label>Special features / amenities</Label>
        <span className="text-xs text-text-secondary">{current.length} selected</span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {AMENITY_GROUPS.map((group) => (
          <div key={group.label} className="flex flex-col gap-1.5 rounded-lg border border-border p-3">
            <p className="text-xs font-medium text-text-secondary">{group.label}</p>
            {group.values.map((value) => (
              <label key={value} className="flex items-center gap-2 text-sm text-gold-foreground">
                <Checkbox checked={current.includes(value)} onCheckedChange={(c) => toggle(value, c === true)} />
                {AMENITY_LABELS[value]}
              </label>
            ))}
          </div>
        ))}
      </div>
      {saved && (
        <p aria-live="polite" className="text-xs text-success">
          Saved.
        </p>
      )}
      <Button type="button" disabled={update.isPending} onClick={onSave} className="w-full bg-gold text-gold-foreground hover:bg-gold/85 sm:w-auto sm:self-start">
        {update.isPending ? 'Saving...' : 'Save amenities'}
      </Button>
    </div>
  );
}

function PriceTierEditor({ businessId }: { businessId: string }) {
  const utils = trpc.useUtils();
  const business = useMyBusinessLite(businessId);
  const [tier, setTier] = useState<PriceTier | null | undefined>(undefined);
  const [saved, setSaved] = useState(false);
  const update = trpc.businesses.updateMyBusiness.useMutation({
    onSuccess: () => {
      utils.businesses.getMyBusinesses.invalidate();
      setSaved(true);
    },
  });

  const current = tier !== undefined ? tier : (business?.priceTier ?? null);

  return (
    <div className="flex flex-col gap-2">
      <Label>Price range</Label>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PRICE_TIER_VALUES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTier(t);
              setSaved(false);
              update.mutate({ id: businessId, priceTier: t });
            }}
            aria-pressed={current === t}
            className={`flex flex-col items-center gap-0.5 rounded-lg border p-2.5 text-center outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 ${current === t ? 'border-gold bg-gold/10' : 'border-border'}`}
          >
            <span className="font-heading text-base font-semibold text-foreground">{PRICE_TIER_COPY[t].symbol}</span>
            <span className="text-xs text-foreground">{PRICE_TIER_COPY[t].label}</span>
            <span className="text-[10px] text-text-secondary">{PRICE_TIER_COPY[t].hint}</span>
          </button>
        ))}
      </div>
      {saved && (
        <p aria-live="polite" className="text-xs text-success">
          Saved.
        </p>
      )}
    </div>
  );
}

// Step 6 "Service Areas (Delivery Businesses)... multi-select covered
// areas or custom radius, map visualization." The map here shows the
// business's own registered location pin only (via the same
// `LocationMapPreview` Steps 3-4 already built for
// `LocationsManager`) — it does not draw a radius circle overlay; a
// real radius-circle Mapbox layer is a materially bigger scope increase
// than this phase's own time budget, so this is a disclosed
// simplification, not a silent gap. See BLOCKERS.md #237.
function ServiceAreasEditor({ businessId, latitude, longitude }: { businessId: string; latitude: number | null; longitude: number | null }) {
  const utils = trpc.useUtils();
  const business = useMyBusinessLite(businessId);
  const [areas, setAreas] = useState<string[] | null>(null);
  const [areaInput, setAreaInput] = useState('');
  const [radius, setRadius] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const update = trpc.businesses.updateMyBusiness.useMutation({
    onSuccess: () => {
      utils.businesses.getMyBusinesses.invalidate();
      setSaved(true);
    },
  });

  const currentAreas = areas ?? business?.serviceAreas ?? [];
  const currentRadius = radius !== null ? radius : (business?.serviceRadiusKm != null ? String(business.serviceRadiusKm) : '');

  const addArea = () => {
    const trimmed = areaInput.trim();
    if (!trimmed || currentAreas.some((a) => a.toLowerCase() === trimmed.toLowerCase())) return;
    setAreas([...currentAreas, trimmed]);
    setAreaInput('');
    setSaved(false);
  };

  const removeArea = (area: string) => {
    setAreas(currentAreas.filter((a) => a !== area));
    setSaved(false);
  };

  const onSave = () => {
    const parsedRadius = currentRadius.trim() === '' ? undefined : Number(currentRadius.trim());
    update.mutate({
      id: businessId,
      serviceAreas: currentAreas,
      ...(parsedRadius != null && Number.isInteger(parsedRadius) && parsedRadius > 0 ? { serviceRadiusKm: parsedRadius } : {}),
    });
  };

  const pins: MapPin[] = latitude != null && longitude != null ? [{ id: businessId, label: 'Your business', latitude, longitude }] : [];

  return (
    <div className="flex flex-col gap-2">
      <Label>Service areas (for delivery businesses)</Label>
      {currentAreas.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {currentAreas.map((area) => (
            <li key={area} className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs text-foreground">
              {area}
              <button
                type="button"
                aria-label={`Remove ${area}`}
                onClick={() => removeArea(area)}
                className="rounded-full text-text-secondary outline-none hover:text-error focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center gap-2">
        <Input
          value={areaInput}
          onChange={(e) => setAreaInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addArea();
            }
          }}
          placeholder="e.g. Khalifa City"
          className="flex-1"
        />
        <Button type="button" variant="outline" size="sm" onClick={addArea} disabled={!areaInput.trim()} className="gap-1.5">
          <Plus className="size-3.5" /> Add
        </Button>
      </div>
      <div className="flex items-center gap-2">
        <Label htmlFor={`service-radius-${businessId}`} className="shrink-0 text-xs text-text-secondary">
          Or a custom radius (km)
        </Label>
        <Input
          id={`service-radius-${businessId}`}
          type="number"
          min={1}
          max={500}
          value={currentRadius}
          onChange={(e) => {
            setRadius(e.target.value);
            setSaved(false);
          }}
          className="w-24"
        />
      </div>
      {pins.length > 0 ? (
        <LocationMapPreview pins={pins} />
      ) : (
        <p className="text-xs text-text-secondary">Set a registered address above to preview it on the map.</p>
      )}
      {saved && (
        <p aria-live="polite" className="text-xs text-success">
          Saved.
        </p>
      )}
      <Button type="button" disabled={update.isPending} onClick={onSave} className="w-full bg-gold text-gold-foreground hover:bg-gold/85 sm:w-auto sm:self-start">
        {update.isPending ? 'Saving...' : 'Save service areas'}
      </Button>
    </div>
  );
}
