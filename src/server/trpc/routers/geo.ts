import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { createTRPCRouter, publicProcedure } from '@/server/trpc/trpc';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';

// Registration Phase 7.2 — no session/business context needed for either
// call (both are public), so abuse-prevention is by IP rather than by
// user, same reasoning `checkRateLimit` was already built for. Generous
// enough for real as-you-type autocomplete (a few keystrokes per second)
// without leaving the (paid, per-request) Google API wide open.
const AUTOCOMPLETE_LIMIT = 30;
const AUTOCOMPLETE_WINDOW_SECONDS = 60;

type PlaceSuggestion = { placeId: string; description: string };
type PlaceDetails = { address: string; latitude: number | null; longitude: number | null };

function isConfigured(): boolean {
  return !!process.env.GOOGLE_PLACES_API_KEY;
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
      if (!isConfigured()) return { configured: false, suggestions: [] };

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
      if (!isConfigured()) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Places autocomplete is not configured.' });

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
});
