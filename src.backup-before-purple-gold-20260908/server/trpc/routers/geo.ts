import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { createTRPCRouter, publicProcedure } from '@/server/trpc/trpc';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';
import { getBooleanSetting } from '@/lib/settings';
import { UAE_EMIRATE_VALUES } from '@/server/db/schema/enums';

// Registration Phase 7.2 — no session/business context needed for either
// call (both are public), so abuse-prevention is by IP rather than by
// user, same reasoning `checkRateLimit` was already built for. Generous
// enough for real as-you-type autocomplete (a few keystrokes per second)
// without leaving the (paid, per-request) Google API wide open.
const AUTOCOMPLETE_LIMIT = 30;
const AUTOCOMPLETE_WINDOW_SECONDS = 60;

type PlaceSuggestion = { placeId: string; description: string };
type PlaceDetails = { address: string; latitude: number | null; longitude: number | null };
// Business Directory Phase 10.1 task 5 -- homepage "Businesses in
// [Current City]" section. `emirate` is only ever one of the 7
// canonical `UAE_EMIRATE_VALUES` spellings (matched case-insensitively
// against Google's own `administrative_area_level_1` component, which
// already uses the real emirate name) or null -- never an arbitrary
// Google string -- so the homepage component can pass it straight into
// `businesses.searchByLocation` without a second reconciliation step.
type ReverseGeocodeResult = { configured: boolean; city: string | null; emirate: (typeof UAE_EMIRATE_VALUES)[number] | null };

// Admin Panel Upgrade — `feature_flag:google_places` is an additive
// admin opt-OUT, not an alternative to the env var: with no key set
// this already returns false regardless of the flag, and with a key
// set the flag defaults to enabled (true) so this is a no-op change
// for every environment until an admin explicitly disables it.
async function isConfigured(): Promise<boolean> {
  if (!process.env.GOOGLE_PLACES_API_KEY) return false;
  return getBooleanSetting('feature_flag:google_places', true);
}

export const geoRouter = createTRPCRouter({
  // Task 2. Returns `configured: false` (not an error) when
  // GOOGLE_PLACES_API_KEY is unset — task 4's "graceful fallback" is
  // implemented at this level, not just in the UI, so any caller
  // (including a future non-UI one) gets the same honest signal instead
  // of a thrown error for what is really just "this feature isn't
  // provisioned yet." `components=country:ae` biases results to the UAE,
  // matching this app's own community scope — not a hard restriction
  // Google enforces, just a ranking hint.
  autocompletePlaces: publicProcedure
    .input(z.object({ query: z.string().trim().min(2).max(200) }))
    .query(async ({ ctx, input }): Promise<{ configured: boolean; suggestions: PlaceSuggestion[] }> => {
      if (!(await isConfigured())) return { configured: false, suggestions: [] };

      const rateLimit = await checkRateLimit(`geo:autocomplete:ip:${ctx.clientIp}`, AUTOCOMPLETE_LIMIT, AUTOCOMPLETE_WINDOW_SECONDS);
      if (!rateLimit.allowed) {
        throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: `Too many searches. Try again in ${formatRetryAfter(rateLimit.retryAfterSeconds)}.` });
      }

      try {
        const url = new URL('https://maps.googleapis.com/maps/api/place/autocomplete/json');
        url.searchParams.set('input', input.query);
        url.searchParams.set('components', 'country:ae');
        url.searchParams.set('key', process.env.GOOGLE_PLACES_API_KEY!);
        const res = await fetch(url);
        const data = await res.json();

        if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
          // Task 4 — an API-side failure (bad key, quota, etc.) degrades
          // to "no suggestions" rather than a thrown error surfacing a
          // raw Google status code to the end user.
          return { configured: true, suggestions: [] };
        }

        const suggestions: PlaceSuggestion[] = (data.predictions ?? []).map((p: { place_id: string; description: string }) => ({
          placeId: p.place_id,
          description: p.description,
        }));
        return { configured: true, suggestions };
      } catch {
        return { configured: true, suggestions: [] };
      }
    }),

  // Not named in task 2's own list, but structurally required by task 3's
  // "click suggestion pre-fills address + latitude/longitude" — Google's
  // Autocomplete predictions never include geometry (by design, in both
  // the legacy and current Places APIs); a second "Place Details" call
  // keyed by place_id is the only way to get coordinates. Same "an
  // unbriefed but necessary procedure" precedent as Phase 2.2's
  // listSkillsCatalog. A mutation (not a query) purely for a simpler,
  // one-off imperative call from the click handler — this endpoint is
  // still a plain read with no side effects.
  getPlaceDetails: publicProcedure
    .input(z.object({ placeId: z.string().trim().min(1).max(300) }))
    .mutation(async ({ ctx, input }): Promise<PlaceDetails> => {
      if (!(await isConfigured())) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Places autocomplete is not configured.' });

      const rateLimit = await checkRateLimit(`geo:details:ip:${ctx.clientIp}`, AUTOCOMPLETE_LIMIT, AUTOCOMPLETE_WINDOW_SECONDS);
      if (!rateLimit.allowed) {
        throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: `Too many requests. Try again in ${formatRetryAfter(rateLimit.retryAfterSeconds)}.` });
      }

      const url = new URL('https://maps.googleapis.com/maps/api/place/details/json');
      url.searchParams.set('place_id', input.placeId);
      url.searchParams.set('fields', 'formatted_address,geometry');
      url.searchParams.set('key', process.env.GOOGLE_PLACES_API_KEY!);

      const res = await fetch(url);
      const data = await res.json();
      if (data.status !== 'OK') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Could not look up that place.' });
      }

      return {
        address: data.result?.formatted_address ?? '',
        latitude: data.result?.geometry?.location?.lat ?? null,
        longitude: data.result?.geometry?.location?.lng ?? null,
      };
    }),

  // Business Directory Phase 10.1 task 5 -- "auto-populated based on
  // user location if available." `autocompletePlaces`/`getPlaceDetails`
  // above only ever go text -> coordinates; nothing in this file (or
  // anywhere else, checked before writing this) goes coordinates -> a
  // human-readable place, which the homepage's own browser-geolocation
  // section needs (a raw lat/lng is meaningless as a section heading).
  // Same "configured: false, not an error" graceful-degrade contract
  // as `autocompletePlaces` above -- an unset `GOOGLE_PLACES_API_KEY`,
  // an API-side failure, or a coordinate Google can't place all degrade
  // to a null result rather than a thrown error, so the homepage
  // section can simply not render rather than showing an error state
  // for what is really just "this feature isn't provisioned" or "nothing
  // to show here." Public, IP-rate-limited the same way
  // `autocompletePlaces`/`getPlaceDetails` already are -- there's no
  // session/business context to key off here either.
  reverseGeocode: publicProcedure
    .input(z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) }))
    .query(async ({ ctx, input }): Promise<ReverseGeocodeResult> => {
      if (!(await isConfigured())) return { configured: false, city: null, emirate: null };

      const rateLimit = await checkRateLimit(`geo:reverse:ip:${ctx.clientIp}`, AUTOCOMPLETE_LIMIT, AUTOCOMPLETE_WINDOW_SECONDS);
      if (!rateLimit.allowed) {
        throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: `Too many requests. Try again in ${formatRetryAfter(rateLimit.retryAfterSeconds)}.` });
      }

      try {
        const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
        url.searchParams.set('latlng', `${input.latitude},${input.longitude}`);
        url.searchParams.set('key', process.env.GOOGLE_PLACES_API_KEY!);
        const res = await fetch(url);
        const data = await res.json();

        if (data.status !== 'OK' || !Array.isArray(data.results) || data.results.length === 0) {
          return { configured: true, city: null, emirate: null };
        }

        const components: { long_name: string; types: string[] }[] = data.results[0]?.address_components ?? [];
        const cityComponent =
          components.find((c) => c.types.includes('locality')) ?? components.find((c) => c.types.includes('sublocality'));
        const emirateComponent = components.find((c) => c.types.includes('administrative_area_level_1'));
        const matchedEmirate =
          UAE_EMIRATE_VALUES.find((e) => e.toLowerCase() === (emirateComponent?.long_name ?? '').toLowerCase()) ?? null;

        return { configured: true, city: cityComponent?.long_name ?? null, emirate: matchedEmirate };
      } catch {
        return { configured: true, city: null, emirate: null };
      }
    }),

  // Business Registration Steps 3-4 — "Verify address" button, brief's
  // own `business.verifyAddress(address, emirate)`. Lives here (not on
  // `businessesRouter`) since it's a stateless geocoding lookup with no
  // business-ownership context, same shape as `reverseGeocode`/
  // `autocompletePlaces` right above — reusing this file's own
  // `isConfigured`/rate-limit wiring rather than duplicating the Google
  // Places key check in a second router. `verified: true` means Google
  // Geocoding actually resolved the address to a specific location
  // (`ROOFTOP`/`RANGE_INTERPOLATED` precision), not just "the API call
  // succeeded" — a `GEOMETRIC_CENTER`/`APPROXIMATE` match (e.g. Google
  // could only place the emirate, not the street) reports `verified:
  // false` with the coordinates still returned as a best-effort hint.
  verifyAddress: publicProcedure
    .input(z.object({ address: z.string().trim().min(1).max(2000), emirate: z.string().trim().max(60).optional() }))
    .query(async ({ ctx, input }): Promise<{ configured: boolean; verified: boolean; formattedAddress: string | null; latitude: number | null; longitude: number | null }> => {
      if (!(await isConfigured())) return { configured: false, verified: false, formattedAddress: null, latitude: null, longitude: null };

      const rateLimit = await checkRateLimit(`geo:verify-address:ip:${ctx.clientIp}`, AUTOCOMPLETE_LIMIT, AUTOCOMPLETE_WINDOW_SECONDS);
      if (!rateLimit.allowed) {
        throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: `Too many requests. Try again in ${formatRetryAfter(rateLimit.retryAfterSeconds)}.` });
      }

      try {
        const query = [input.address, input.emirate, 'United Arab Emirates'].filter(Boolean).join(', ');
        const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
        url.searchParams.set('address', query);
        url.searchParams.set('key', process.env.GOOGLE_PLACES_API_KEY!);
        const res = await fetch(url);
        const data = await res.json();

        if (data.status !== 'OK' || !Array.isArray(data.results) || data.results.length === 0) {
          return { configured: true, verified: false, formattedAddress: null, latitude: null, longitude: null };
        }

        const result = data.results[0];
        const precision: string = result?.geometry?.location_type ?? '';
        return {
          configured: true,
          verified: precision === 'ROOFTOP' || precision === 'RANGE_INTERPOLATED',
          formattedAddress: result?.formatted_address ?? null,
          latitude: result?.geometry?.location?.lat ?? null,
          longitude: result?.geometry?.location?.lng ?? null,
        };
      } catch {
        return { configured: true, verified: false, formattedAddress: null, latitude: null, longitude: null };
      }
    }),
});
