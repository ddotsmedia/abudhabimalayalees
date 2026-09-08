import { randomBytes } from 'node:crypto';
import type { businesses } from '@/server/db/schema';

// SEO Phase 4.2 — Google Business Profile integration.
//
// THE CENTRAL RECONCILIATION (see BLOCKERS.md for the full writeup):
// Google's real Business Profile API (formerly "Google My Business
// API") is NOT a self-service API. Unlike Google Places
// (GOOGLE_PLACES_API_KEY, Registration Phase 7.2 — an API key alone is
// enough) or this app's existing Google **login** OAuth (Better Auth's
// own GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET, a completely different
// scope), Google requires an explicit manual access-request/approval
// process before any app can call this API at all — specifically to
// prevent abuse of real third-party business listings. This app almost
// certainly does not have that access, and there is no way to obtain
// it from inside a coding sandbox: it requires a real business
// justification submitted to Google and human review on Google's side.
// The `business.manage` scope this feature needs is additionally a
// Google "restricted/sensitive scope" requiring its own OAuth
// consent-screen verification, separate from whatever this app's
// *existing* Google login consent-screen configuration currently has
// approved — so a present GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET does
// NOT imply this feature is usable, and this module deliberately does
// not assume otherwise.
//
// So: a new, distinct env var, GOOGLE_BUSINESS_PROFILE_ENABLED (a
// simple boolean flag — NOT reusing GOOGLE_CLIENT_ID's presence as a
// proxy for "GMB access granted", since it isn't one). Unset/false
// (its state in every real environment right now) makes every GMB
// procedure return a real, typed "not configured" result rather than
// attempting a real OAuth handshake or API call that would fail
// confusingly on Google's side. This is the same "build the full
// feature, degrade to {configured:false}/inert until a real credential
// exists" pattern as GOOGLE_PLACES_API_KEY (src/server/trpc/routers/
// geo.ts's own `isConfigured()`) and GREEN_API_INSTANCE_ID/TOKEN
// (src/lib/whatsapp.ts's own `isWhatsAppConfigured()`) — just one
// layer more careful, because here even a present client ID doesn't
// imply capability.
export function isGmbEnabled(): boolean {
  return process.env.GOOGLE_BUSINESS_PROFILE_ENABLED === 'true';
}

function getBaseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? 'https://abudhabimalayalees.com';
}

// Real Business Profile management scope — confirmed against Google's
// own docs (https://developers.google.com/my-business/content/basic-setup#oauth):
// `https://www.googleapis.com/auth/business.manage`. Not reused from
// Better Auth's own Google login scope list (`openid email profile`) —
// a completely different, restricted/sensitive scope requiring its own
// separate consent-screen verification.
const GMB_OAUTH_SCOPE = 'https://www.googleapis.com/auth/business.manage';
const GOOGLE_OAUTH_AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
export const GOOGLE_OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';

// The callback route this app owns — see
// src/app/api/business-settings/gmb-callback/route.ts. Kept as its own
// standalone route (not folded into Better Auth's own `/api/auth/
// [...all]` catch-all) since this is a business-scoped connection flow,
// not a user-login flow — Better Auth has no concept of "which business
// this OAuth round-trip is for."
export function getGmbRedirectUri(): string {
  return `${getBaseUrl()}/api/business-settings/gmb-callback`;
}

// Builds the real Google OAuth 2.0 authorization-request URL — genuinely
// correct and ready to redirect a real user through Google's real
// consent screen the moment (a) a human gets real Business Profile API
// access granted by Google for this app's OAuth client and (b)
// GOOGLE_BUSINESS_PROFILE_ENABLED is flipped to true. `state` carries
// the businessId (plus a CSRF nonce) through the round trip so the
// callback route knows which business this connection is for and can
// reject a forged/replayed callback — same purpose `state` always
// serves in OAuth, not a new invention for this app.
//
// Never actually called against a real user in this task's own
// verification (see BLOCKERS.md) — there is no real Google account this
// sandbox can drive through a live consent screen, and no real approved
// API access to complete the round trip with even if there were. Tested
// as a pure string-building function instead.
export function buildGmbAuthorizationUrl(businessId: string): { url: string; state: string } {
  const nonce = randomBytes(16).toString('hex');
  const state = `${businessId}.${nonce}`;

  const url = new URL(GOOGLE_OAUTH_AUTHORIZE_URL);
  url.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID ?? '');
  url.searchParams.set('redirect_uri', getGmbRedirectUri());
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', GMB_OAUTH_SCOPE);
  url.searchParams.set('access_type', 'offline'); // needed for a refresh_token back
  url.searchParams.set('prompt', 'consent'); // forces refresh_token on every connect, not just the first
  url.searchParams.set('state', state);

  return { url: url.toString(), state };
}

// Parses the `state` param back apart on the callback side. Returns
// null on anything malformed (not two dot-separated non-empty parts) —
// the callback route treats that as a rejected/forged callback, never
// as "businessId is somehow empty."
export function parseGmbState(state: string): { businessId: string; nonce: string } | null {
  const parts = state.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  return { businessId: parts[0], nonce: parts[1] };
}

export type GmbTokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
};

// Real token exchange against Google's real token endpoint — genuinely
// correct and ready to use the moment this feature is actually enabled,
// but never actually called anywhere while isGmbEnabled() is false (see
// the callback route, which short-circuits before ever reaching this).
export async function exchangeGmbAuthorizationCode(code: string): Promise<GmbTokenResponse> {
  const res = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID ?? '',
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? '',
      redirect_uri: getGmbRedirectUri(),
      grant_type: 'authorization_code',
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Google token exchange failed: ${res.status} ${text}`);
  }
  return res.json();
}

// The real fields a GMB "Location" sync payload would draw from, per
// BLOCKERS.md's own confirmed field list — `businesses.name`/`address`/
// `phone`/`category`/`logoUrl`/`coverImageUrl`/`businessHours`. Built as
// a real, independently unit-testable function so this phase's own
// verification can prove the shaping logic works with synthetic
// connected-row data, without ever calling Google.
//
// `regularHours` can only ever forward the free-text `businessHours`
// blob as a single opaque string — this schema has no structured
// per-day open/close hours anywhere (SEO Phase 2.1 already flagged this
// same gap for `openingHoursSpecification`; Registration Phase 4.3's
// `businessHours` column is unstructured free text by design, see
// businesses.ts's own comment). A real GMB `regularHours` field expects
// a structured `periods` array (dayOfWeek + openTime/closeTime per
// day) — this payload cannot produce that today, so `regularHoursText`
// is deliberately named to signal "unstructured, best-effort" rather
// than pretending to match GMB's real schema shape. Same disclosed
// limitation as SEO Phase 2.1, not silently papered over.
export type GmbSyncPayload = {
  title: string;
  address: string | null;
  primaryPhone: string | null;
  categoryText: string;
  profilePhotoUrl: string | null;
  coverPhotoUrl: string | null;
  regularHoursText: string | null;
};

export function buildGmbSyncPayload(business: Pick<typeof businesses.$inferSelect, 'name' | 'address' | 'phone' | 'category' | 'logoUrl' | 'coverImageUrl' | 'businessHours'>): GmbSyncPayload {
  return {
    title: business.name,
    address: business.address ?? null,
    primaryPhone: business.phone ?? null,
    // Real GMB categories are Google's own closed taxonomy of
    // `categoryId` values (e.g. `gcid:restaurant`), not this app's own
    // `businessCategoryEnum` labels — there is no mapping table between
    // the two anywhere in this codebase, and building one is out of
    // scope for this inert-until-enabled phase. `categoryText` is
    // deliberately named (not `categoryId`) to signal it's this app's
    // own free-text category label, forwarded best-effort — a real
    // sync would need a human (or a future lookup) to map it onto a
    // real Google category id before Google's API would accept it.
    categoryText: business.category,
    profilePhotoUrl: business.logoUrl ?? null,
    coverPhotoUrl: business.coverImageUrl ?? null,
    regularHoursText: business.businessHours ?? null,
  };
}
