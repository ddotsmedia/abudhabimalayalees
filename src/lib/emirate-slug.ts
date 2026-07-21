import { slugify } from '@/lib/slugify';
import { UAE_EMIRATE_VALUES, type UaeEmirate } from '@/server/db/schema/enums';

// Business Directory Phase 10.1 task 4 -- canonical lowercase-with-
// hyphens slug format for the shareable `?emirate=`/`?city=` URL
// params (task 4's own example, `?emirate=dubai&city=downtown`, is
// exactly this shape for a single-word emirate). Reuses this app's own
// existing `slugify` helper -- the same one every other display-string-
// to-URL-id conversion in this codebase already uses -- rather than a
// second bespoke slugger. `EMIRATE_SLUGS` is built once from the
// canonical `UAE_EMIRATE_VALUES` list so a new emirate only ever needs
// to be added in one place. See BLOCKERS.md #156.
export const EMIRATE_SLUGS: Record<UaeEmirate, string> = Object.fromEntries(
  UAE_EMIRATE_VALUES.map((e) => [e, slugify(e)])
) as Record<UaeEmirate, string>;

const SLUG_TO_EMIRATE = new Map<string, UaeEmirate>(UAE_EMIRATE_VALUES.map((e) => [slugify(e), e]));

export function emirateToSlug(emirate: UaeEmirate): string {
  return EMIRATE_SLUGS[emirate];
}

// Case-insensitive against the slug itself -- a generated slug is
// already lowercase, but a URL a person hand-types or shares from
// memory (`?emirate=Dubai`) might not be. Returns undefined for
// anything that doesn't match one of the 7 canonical emirates rather
// than guessing or silently falling back to a default.
export function slugToEmirate(slug: string | null | undefined): UaeEmirate | undefined {
  if (!slug) return undefined;
  return SLUG_TO_EMIRATE.get(slug.trim().toLowerCase());
}

// City/area slugs are matched dynamically at the call site against
// `businesses.getAreasByEmirate`'s own live result (there is no fixed
// city list to build a reverse map from ahead of time -- `area` is
// free text, see BLOCKERS.md #156) -- callers slugify each returned
// area and compare against the URL's `city` param themselves.
export { slugify };
