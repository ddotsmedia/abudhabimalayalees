import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/server/db';
import { businesses, businessGoogleProfile } from '@/server/db/schema';
import { isGmbEnabled, parseGmbState, exchangeGmbAuthorizationCode } from '@/lib/google-business-profile';
import { encryptVaultString } from '@/lib/vault-encryption';

// SEO Phase 4.2 — the real Google OAuth callback for the Business
// Profile connect flow (see src/lib/google-business-profile.ts's own
// `buildGmbAuthorizationUrl`/`getGmbRedirectUri`, which point here). A
// standalone route, not folded into Better Auth's own `/api/auth/
// [...all]` catch-all — this is a business-scoped connection flow
// Better Auth has no concept of, same reasoning documented on
// `getGmbRedirectUri`.
//
// Genuinely correct end-to-end (session check → state/CSRF check →
// ownership check → real token exchange → vault-encrypted token
// storage), ready to work the moment a human both gets real Business
// Profile API access granted by Google and sets
// GOOGLE_BUSINESS_PROFILE_ENABLED=true. Never actually driven through a
// live Google consent screen in this task's own verification — there's
// no real Google account this sandbox can drive through one, and no
// real approved API access to complete the round trip with even if
// there were (see BLOCKERS.md). The `!isGmbEnabled()` guard below is
// the only branch this route can ever actually take right now, and is
// exactly the branch this task's own live verification exercises.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const redirectBase = '/business-settings/integrations';

  if (!isGmbEnabled()) {
    return NextResponse.redirect(new URL(`${redirectBase}?gmb_error=not_configured`, url.origin));
  }

  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    return NextResponse.redirect(new URL('/login?redirect=/business-settings/integrations', url.origin));
  }

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  if (!code || !state) {
    return NextResponse.redirect(new URL(`${redirectBase}?gmb_error=invalid_callback`, url.origin));
  }

  const parsedState = parseGmbState(state);
  if (!parsedState) {
    return NextResponse.redirect(new URL(`${redirectBase}?gmb_error=invalid_state`, url.origin));
  }

  const [business] = await db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, parsedState.businessId)).limit(1);
  if (!business || business.ownerId !== session.user.id) {
    return NextResponse.redirect(new URL(`${redirectBase}?gmb_error=forbidden`, url.origin));
  }

  try {
    const tokens = await exchangeGmbAuthorizationCode(code);
    const accessTokenEnc = encryptVaultString(tokens.access_token);
    const refreshTokenEnc = tokens.refresh_token ? encryptVaultString(tokens.refresh_token) : null;
    const now = new Date();

    // Upsert-by-businessId — `businessGoogleProfile`'s own unique
    // constraint on `businessId` (see that table's own comment) means a
    // re-connect replaces the same row rather than accumulating
    // duplicates.
    const [existing] = await db.select({ id: businessGoogleProfile.id }).from(businessGoogleProfile).where(eq(businessGoogleProfile.businessId, parsedState.businessId)).limit(1);
    const values = {
      businessId: parsedState.businessId,
      accessTokenCiphertext: accessTokenEnc.ciphertext,
      refreshTokenCiphertext: refreshTokenEnc?.ciphertext ?? null,
      encryptionKeyId: accessTokenEnc.keyId,
      tokenExpiresAt: new Date(now.getTime() + tokens.expires_in * 1000),
      connectedAt: now,
      syncStatus: 'connected' as const,
      lastSyncError: null,
      updatedAt: now,
    };

    if (existing) {
      await db.update(businessGoogleProfile).set(values).where(eq(businessGoogleProfile.id, existing.id));
    } else {
      await db.insert(businessGoogleProfile).values(values);
    }

    return NextResponse.redirect(new URL(`${redirectBase}?gmb_connected=true`, url.origin));
  } catch (err) {
    console.error('[gmb-callback] token exchange failed:', err);
    return NextResponse.redirect(new URL(`${redirectBase}?gmb_error=token_exchange_failed`, url.origin));
  }
}
