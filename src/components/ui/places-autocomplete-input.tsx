'use client';

import { useEffect, useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Input } from '@/components/ui/input';

export type PlaceSelection = { address: string; latitude: number | null; longitude: number | null };

// Registration Phase 7.2 task 3 — reusable across every location field
// this phase targets. Task 4's "graceful fallback" needs no special-case
// branch here: `geo.autocompletePlaces` itself returns `configured:
// false` (missing API key) or an empty `suggestions` array (API error/
// zero results) rather than throwing, so the dropdown simply never
// renders in either case and this behaves like a plain `Input` — same
// component, same props, whether or not GOOGLE_PLACES_API_KEY is set.
export function PlacesAutocompleteInput({
  id,
  value,
  onChange,
  onPlaceSelect,
  placeholder,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onPlaceSelect?: (place: PlaceSelection) => void;
  placeholder?: string;
}) {
  const [debouncedQuery, setDebouncedQuery] = useState(value);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(value), 300);
    return () => clearTimeout(timer);
  }, [value]);

  const { data } = trpc.geo.autocompletePlaces.useQuery(
    { query: debouncedQuery },
    { enabled: debouncedQuery.trim().length >= 2 && !dismissed }
  );
  const getPlaceDetails = trpc.geo.getPlaceDetails.useMutation();

  const suggestions = !dismissed && data?.configured ? data.suggestions : [];

  const onSelect = async (placeId: string) => {
    setDismissed(true);
    try {
      const details = await getPlaceDetails.mutateAsync({ placeId });
      onChange(details.address);
      onPlaceSelect?.(details);
    } catch {
      // Details lookup failing (rate limit, transient API error) just
      // leaves whatever the user already typed in place — same
      // graceful-degrade posture as the rest of this feature, not a
      // thrown error interrupting the form.
    }
  };

  return (
    <div className="relative">
      <Input
        id={id}
        role="combobox"
        aria-expanded={suggestions.length > 0}
        aria-controls={id ? `${id}-suggestions` : undefined}
        aria-autocomplete="list"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setDismissed(false);
        }}
        placeholder={placeholder}
        autoComplete="off"
      />
      {suggestions.length > 0 && (
        <ul id={id ? `${id}-suggestions` : undefined} role="listbox" className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-border bg-card shadow-md">
          {suggestions.map((s) => (
            <li key={s.placeId} role="option" aria-selected="false">
              <button
                type="button"
                onClick={() => onSelect(s.placeId)}
                className="flex w-full items-center px-3 py-2 text-left text-sm hover:bg-muted"
              >
                {s.description}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
